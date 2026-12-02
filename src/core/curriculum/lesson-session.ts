import type { AlternativeMoveValidatorPort } from '../../contracts/alternative-move-validator-port';
import type { Exercise } from '../../contracts/curriculum-schema';
import { applyChessMove } from '../chess/chess-engine-rules';
import type { BoardArrow, BoardOrientation, Square } from '../chess/types';

export type LessonSessionMode = 'lesson' | 'placement';
export type LessonCardStatus = 'awaiting' | 'correct' | 'wrong';
/** Mapeável para ChessSoundEvent: correct -> 'lesson-correct', wrong -> 'lesson-wrong'. */
export type LessonFeedbackSound = 'correct' | 'wrong';

export type LessonSessionOptions = {
  mode?: LessonSessionMode;
  minAccuracyPercent?: number;
};

export type LessonSessionState = {
  readonly mode: LessonSessionMode;
  readonly minAccuracyPercent: number;
  readonly totalExercises: number;
  /** Fila pendente; o primeiro item é o card atual. */
  readonly queue: readonly Exercise[];
  readonly status: LessonCardStatus;
  readonly hintsRevealed: number;
  readonly firstTryCorrect: number;
  readonly mistakesCount: number;
  readonly missedExerciseIds: readonly string[];
  /** Som do feedback do card atual; volta a null em continueLesson. */
  readonly lastFeedbackSound: LessonFeedbackSound | null;
  /** Incrementa a cada submissão avaliada (correta ou errada); permite à UI distinguir feedbacks repetidos. */
  readonly feedbackSeq: number;
};

/** Destino do card após erro: none (sem repetição), now (repete no lugar), end (volta ao fim da fila). */
export type LessonRetry = 'none' | 'now' | 'end';

export type LessonCard = {
  readonly exercise: Exercise;
  readonly presentedFen: string;
  readonly orientation: BoardOrientation;
  readonly lastMove?: { readonly from: Square; readonly to: Square };
  readonly arrows: readonly BoardArrow[];
  readonly revealedHints: readonly string[];
  readonly status: LessonCardStatus;
  readonly interactive: boolean;
  readonly canRequestHint: boolean;
  readonly feedback?: string;
  readonly retry: LessonRetry;
};

export type LessonProgress = { readonly done: number; readonly total: number };

export type LessonSummary = {
  readonly totalExercises: number;
  readonly firstTryCorrect: number;
  readonly accuracyPercent: number;
  readonly mistakesCount: number;
  readonly missedExerciseIds: readonly string[];
  readonly completed: boolean;
  readonly passed: boolean;
};

const DEFAULT_MIN_ACCURACY_PERCENT = 80;

type PresentedPosition = {
  readonly fen: string;
  readonly lastMove?: { readonly from: Square; readonly to: Square };
};

function normalizeUci(uci: string): string {
  return uci.trim().toLowerCase();
}

function getPresentedPosition(exercise: Exercise): PresentedPosition {
  if (exercise.opponent_pre_move_uci === undefined) {
    return { fen: exercise.fen };
  }
  const result = applyChessMove(exercise.fen, exercise.opponent_pre_move_uci);
  if (!result.ok) {
    return { fen: exercise.fen };
  }
  return { fen: result.fen, lastMove: { from: result.from, to: result.to } };
}

function matchesExactly(exercise: Exercise, uci: string): boolean {
  const candidate = normalizeUci(uci);
  return exercise.solution_uci.some((solution) => normalizeUci(solution) === candidate);
}

export function createLessonSession(
  exercises: readonly Exercise[],
  options: LessonSessionOptions = {}
): LessonSessionState {
  if (exercises.length === 0) {
    throw new Error('Sessão de lição inválida: a lista de exercícios está vazia.');
  }
  const seen = new Set<string>();
  for (const exercise of exercises) {
    if (seen.has(exercise.exercise_id)) {
      throw new Error(`Sessão de lição inválida: exercise_id duplicado "${exercise.exercise_id}".`);
    }
    seen.add(exercise.exercise_id);
    if (exercise.type === 'MULTIPLE_CHOICE') {
      const { choices, correct_choice_index: index } = exercise;
      if (choices === undefined || choices.length === 0 || index === undefined) {
        throw new Error(
          `Sessão de lição inválida: MULTIPLE_CHOICE "${exercise.exercise_id}" exige choices e correct_choice_index.`
        );
      }
      if (!Number.isInteger(index) || index < 0 || index >= choices.length) {
        throw new Error(
          `Sessão de lição inválida: correct_choice_index ${String(index)} fora do intervalo em "${exercise.exercise_id}".`
        );
      }
    }
  }

  return {
    mode: options.mode ?? 'lesson',
    minAccuracyPercent: options.minAccuracyPercent ?? DEFAULT_MIN_ACCURACY_PERCENT,
    totalExercises: exercises.length,
    queue: [...exercises],
    status: 'awaiting',
    hintsRevealed: 0,
    firstTryCorrect: 0,
    mistakesCount: 0,
    missedExerciseIds: [],
    lastFeedbackSound: null,
    feedbackSeq: 0,
  };
}

export function getCurrentCard(state: LessonSessionState): LessonCard | null {
  const exercise = state.queue[0];
  if (exercise === undefined) {
    return null;
  }
  const presented = getPresentedPosition(exercise);
  const awaiting = state.status === 'awaiting';
  const feedback =
    state.status === 'correct'
      ? exercise.feedback_success
      : state.status === 'wrong'
        ? exercise.feedback_error
        : undefined;

  return {
    exercise,
    presentedFen: presented.fen,
    orientation: exercise.orientation,
    ...(presented.lastMove !== undefined ? { lastMove: presented.lastMove } : {}),
    arrows: exercise.arrows,
    revealedHints: exercise.hints.slice(0, state.hintsRevealed),
    status: state.status,
    interactive: awaiting && exercise.type !== 'MULTIPLE_CHOICE',
    canRequestHint:
      awaiting && state.mode === 'lesson' && state.hintsRevealed < exercise.hints.length,
    ...(feedback !== undefined ? { feedback } : {}),
    retry:
      state.status !== 'wrong' || state.mode === 'placement'
        ? 'none'
        : exercise.type === 'GUIDED_THEORY'
          ? 'now'
          : 'end',
  };
}

/**
 * Único ponto assíncrono: UCI exato primeiro; se falhar, consulta o validador opcional (RN02).
 */
export async function evaluateMoveAnswer(
  exercise: Exercise,
  uci: string,
  validator?: AlternativeMoveValidatorPort
): Promise<boolean> {
  const { fen } = getPresentedPosition(exercise);
  const move = applyChessMove(fen, normalizeUci(uci));
  if (!move.ok) {
    return false;
  }
  if (matchesExactly(exercise, move.uci)) {
    return true;
  }
  if (validator?.isEquivalentWinningMove === undefined) {
    return false;
  }
  return await validator.isEquivalentWinningMove(fen, move.uci, exercise.solution_uci);
}

function resolveAnswer(state: LessonSessionState, isCorrect: boolean): LessonSessionState {
  const exercise = state.queue[0];
  if (exercise === undefined) {
    return state;
  }
  if (isCorrect) {
    const hadMistake = state.missedExerciseIds.includes(exercise.exercise_id);
    return {
      ...state,
      status: 'correct',
      firstTryCorrect: state.firstTryCorrect + (hadMistake ? 0 : 1),
      feedbackSeq: state.feedbackSeq + 1,
      lastFeedbackSound: 'correct',
    };
  }
  return {
    ...state,
    status: 'wrong',
    mistakesCount: state.mistakesCount + 1,
    missedExerciseIds: state.missedExerciseIds.includes(exercise.exercise_id)
      ? state.missedExerciseIds
      : [...state.missedExerciseIds, exercise.exercise_id],
    feedbackSeq: state.feedbackSeq + 1,
    lastFeedbackSound: 'wrong',
  };
}

/**
 * `isCorrect` deve vir SEMPRE de `evaluateMoveAnswer` (que valida legalidade, UCI exato e
 * validador opcional). Sem ele, usa-se apenas a comparação UCI exata.
 */
export function submitMove(
  state: LessonSessionState,
  uci: string,
  isCorrect?: boolean
): LessonSessionState {
  const exercise = state.queue[0];
  if (
    exercise === undefined ||
    state.status !== 'awaiting' ||
    exercise.type === 'MULTIPLE_CHOICE'
  ) {
    return state;
  }
  const { fen } = getPresentedPosition(exercise);
  const move = applyChessMove(fen, normalizeUci(uci));
  if (!move.ok) {
    return state;
  }
  return resolveAnswer(state, isCorrect ?? matchesExactly(exercise, move.uci));
}

export function submitChoice(state: LessonSessionState, index: number): LessonSessionState {
  const exercise = state.queue[0];
  if (
    exercise === undefined ||
    state.status !== 'awaiting' ||
    exercise.type !== 'MULTIPLE_CHOICE'
  ) {
    return state;
  }
  return resolveAnswer(state, index === exercise.correct_choice_index);
}

export function requestHint(state: LessonSessionState): LessonSessionState {
  const exercise = state.queue[0];
  if (
    exercise === undefined ||
    state.status !== 'awaiting' ||
    state.mode !== 'lesson' ||
    state.hintsRevealed >= exercise.hints.length
  ) {
    return state;
  }
  return { ...state, hintsRevealed: state.hintsRevealed + 1 };
}

export function continueLesson(state: LessonSessionState): LessonSessionState {
  const exercise = state.queue[0];
  if (exercise === undefined || state.status === 'awaiting') {
    return state;
  }
  const rest = state.queue.slice(1);

  if (state.status === 'correct' || state.mode === 'placement') {
    return { ...state, queue: rest, status: 'awaiting', hintsRevealed: 0, lastFeedbackSound: null };
  }

  if (exercise.type === 'GUIDED_THEORY') {
    return { ...state, status: 'awaiting', lastFeedbackSound: null };
  }

  return {
    ...state,
    queue: [...rest, exercise],
    status: 'awaiting',
    hintsRevealed: 0,
    lastFeedbackSound: null,
  };
}

/**
 * done = cards resolvidos definitivamente (acerto, ou erro em placement). Erro re-enfileirado
 * ou repetido em lição não avança. O card atual já resolvido (correct / wrong em placement) conta.
 */
export function getLessonProgress(state: LessonSessionState): LessonProgress {
  const currentResolved =
    state.queue.length > 0 &&
    (state.status === 'correct' || (state.status === 'wrong' && state.mode === 'placement'));
  const done = state.totalExercises - state.queue.length + (currentResolved ? 1 : 0);
  return { done, total: state.totalExercises };
}

export function getLessonSummary(state: LessonSessionState): LessonSummary {
  const completed = state.queue.length === 0;
  const accuracyPercent = Math.round((state.firstTryCorrect / state.totalExercises) * 100);
  const passed =
    state.mode === 'placement'
      ? completed && accuracyPercent >= state.minAccuracyPercent
      : completed;

  return {
    totalExercises: state.totalExercises,
    firstTryCorrect: state.firstTryCorrect,
    accuracyPercent,
    mistakesCount: state.mistakesCount,
    missedExerciseIds: state.missedExerciseIds,
    completed,
    passed,
  };
}

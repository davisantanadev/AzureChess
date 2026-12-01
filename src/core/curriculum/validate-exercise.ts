import { ExerciseSchema, type Exercise } from '../../contracts/curriculum-schema';
import { applyChessMove, loadChessPosition } from '../chess/chess-engine-rules';
import type { BoardOrientation, PieceColor } from '../chess/types';

export type ExerciseIntegrityResult =
  { ok: true; exercise: Exercise } | { ok: false; errors: string[] };

const UCI_MOVE_REGEX = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

function orientationToTurn(orientation: BoardOrientation): PieceColor {
  return orientation === 'white' ? 'w' : 'b';
}

function validateOrientationAndPreMove(
  exercise: Exercise,
  initialFen: string,
  initialTurn: PieceColor,
  errors: string[]
): { effectiveFen: string } {
  let effectiveFen = initialFen;
  let effectiveTurn = initialTurn;

  if (exercise.opponent_pre_move_uci !== undefined) {
    if (!UCI_MOVE_REGEX.test(exercise.opponent_pre_move_uci)) {
      errors.push(
        `opponent_pre_move_uci "${exercise.opponent_pre_move_uci}" não está em notação UCI válida.`
      );
      return { effectiveFen };
    }

    const preMoveResult = applyChessMove(effectiveFen, exercise.opponent_pre_move_uci);
    if (!preMoveResult.ok) {
      errors.push(
        `opponent_pre_move_uci "${exercise.opponent_pre_move_uci}" é ilegal na posição FEN: ${preMoveResult.message}`
      );
      return { effectiveFen };
    }

    if (preMoveResult.state.isGameOver) {
      errors.push(
        `opponent_pre_move_uci "${exercise.opponent_pre_move_uci}" encerra a partida (${preMoveResult.state.status}).`
      );
      return { effectiveFen };
    }

    effectiveFen = preMoveResult.fen;
    effectiveTurn = preMoveResult.state.turn;
  }

  const expectedTurn = orientationToTurn(exercise.orientation);
  const requiresExactTurn =
    exercise.type !== 'BLUNDER_CHECK' || exercise.opponent_pre_move_uci !== undefined;

  if (requiresExactTurn && effectiveTurn !== expectedTurn) {
    errors.push(
      `Orientação "${exercise.orientation}" incompatível com a vez de jogar ("${effectiveTurn}") na posição.`
    );
  }

  return { effectiveFen };
}

function validateChoices(exercise: Exercise, errors: string[]): void {
  if (exercise.type === 'MULTIPLE_CHOICE' && exercise.solution_uci.length === 0) {
    if (exercise.choices === undefined || exercise.correct_choice_index === undefined) {
      errors.push(
        'Exercício MULTIPLE_CHOICE sem solution_uci exige "choices" e "correct_choice_index".'
      );
      return;
    }
  }

  if (exercise.correct_choice_index !== undefined) {
    if (exercise.choices === undefined) {
      errors.push('"correct_choice_index" informado sem lista "choices".');
      return;
    }

    if (exercise.correct_choice_index >= exercise.choices.length) {
      errors.push(
        `correct_choice_index (${exercise.correct_choice_index}) fora dos limites de choices (0..${exercise.choices.length - 1}).`
      );
    }
  }
}

function validateSolutions(exercise: Exercise, effectiveFen: string, errors: string[]): void {
  if (exercise.type !== 'MULTIPLE_CHOICE' && exercise.solution_uci.length === 0) {
    errors.push(`Exercício do tipo ${exercise.type} exige ao menos 1 lance em solution_uci.`);
    return;
  }

  for (const uciMove of exercise.solution_uci) {
    if (!UCI_MOVE_REGEX.test(uciMove)) {
      errors.push(`Lance "${uciMove}" em solution_uci não está em notação UCI válida.`);
      continue;
    }

    const moveResult = applyChessMove(effectiveFen, uciMove);
    if (!moveResult.ok) {
      errors.push(
        `Lance "${uciMove}" em solution_uci é ilegal na posição FEN: ${moveResult.message}`
      );
    }
  }
}

/**
 * Valida estruturalmente (Zod) e semanticamente (regras FIDE via chess.js) um exercício curricular.
 */
export function validateExerciseIntegrity(input: unknown): ExerciseIntegrityResult {
  const parsed = ExerciseSchema.safeParse(input);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'exercício';
      return `Campo "${path}": ${issue.message}`;
    });
    return { ok: false, errors };
  }

  const exercise = parsed.data;
  const loaded = loadChessPosition(exercise.fen);
  if (!loaded.ok) {
    return { ok: false, errors: [loaded.message] };
  }

  if (loaded.state.isGameOver) {
    return {
      ok: false,
      errors: [
        `Posição FEN já está finalizada (${loaded.state.status}) e não aceita novos lances.`,
      ],
    };
  }

  const errors: string[] = [];
  const { effectiveFen } = validateOrientationAndPreMove(
    exercise,
    loaded.state.fen,
    loaded.state.turn,
    errors
  );

  validateChoices(exercise, errors);
  validateSolutions(exercise, effectiveFen, errors);

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, exercise };
}

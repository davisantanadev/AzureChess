import { describe, expect, it, vi } from 'vitest';
import { ExerciseSchema, type ExerciseInput, type Exercise } from '@/contracts/curriculum-schema';
import type { AlternativeMoveValidatorPort } from '@/contracts/alternative-move-validator-port';
import {
  continueLesson,
  createLessonSession,
  evaluateMoveAnswer,
  getCurrentCard,
  getLessonProgress,
  getLessonSummary,
  requestHint,
  submitChoice,
  submitMove,
  type LessonSessionState,
} from '@/core/curriculum/lesson-session';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4_FEN = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const SCHOLAR_FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
const PROMO_FEN = '8/4P2k/8/8/8/8/8/K7 w - - 0 1';

function make(overrides: Partial<ExerciseInput> & { exercise_id: string }): Exercise {
  return ExerciseSchema.parse({
    lesson_id: 'l1',
    type: 'PLAY_MOVE',
    elo_rating: 400,
    fen: SCHOLAR_FEN,
    orientation: 'white',
    tutor_prompt: 'Jogue o melhor lance.',
    solution_uci: ['h5f7'],
    hints: ['Olhe para f7.', 'A dama pode capturar.'],
    feedback_success: 'Mate!',
    feedback_error: 'Tente de novo.',
    ...overrides,
  });
}

const play = (id: string): Exercise => make({ exercise_id: id });
const theory = (id: string): Exercise =>
  make({
    exercise_id: id,
    type: 'GUIDED_THEORY',
    fen: START_FEN,
    solution_uci: ['e2e4'],
    arrows: [{ from: 'e2', to: 'e4', color: 'green' }],
  });
const choice = (id: string): Exercise =>
  make({
    exercise_id: id,
    type: 'MULTIPLE_CHOICE',
    fen: START_FEN,
    solution_uci: [],
    choices: ['A', 'B', 'C'],
    correct_choice_index: 1,
  });
const blunder = (id: string): Exercise =>
  make({
    exercise_id: id,
    type: 'BLUNDER_CHECK',
    fen: START_FEN,
    orientation: 'black',
    opponent_pre_move_uci: 'e2e4',
    solution_uci: ['e7e5'],
  });

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
  }
  return value;
}

function mustCard(state: LessonSessionState) {
  const card = getCurrentCard(state);
  if (!card) throw new Error('sem card');
  return card;
}

describe('lesson-session — máquina de estados pura da lição', () => {
  describe('criação', () => {
    it('RN-LS-01: rejeita lista vazia', () => {
      expect(() => createLessonSession([])).toThrow(/vazi/i);
    });

    it('RN-LS-01: rejeita exercise_id duplicado', () => {
      expect(() => createLessonSession([play('a'), play('a')])).toThrow(/duplicad/i);
    });

    it('RN-LS-02: cards seguem a ordem de entrada e iniciam em awaiting', () => {
      const state = createLessonSession([play('a'), choice('b')]);
      const card = mustCard(state);
      expect(card.exercise.exercise_id).toBe('a');
      expect(card.status).toBe('awaiting');
      expect(card.interactive).toBe(true);
      expect(card.retry).toBe('none');
      expect(card.revealedHints).toEqual([]);
      expect(card.canRequestHint).toBe(true);
    });
  });

  describe('tipos de card', () => {
    it('RN-LS-10: PLAY_MOVE correto marca correct, feedback_success e som correct', () => {
      const s = submitMove(createLessonSession([play('a')]), 'h5f7');
      const card = mustCard(s);
      expect(card.status).toBe('correct');
      expect(card.feedback).toBe('Mate!');
      expect(card.interactive).toBe(false);
      expect(s.lastFeedbackSound).toBe('correct');
    });

    it('RN-LS-11: PLAY_MOVE errado marca wrong, feedback_error e som wrong', () => {
      const s = submitMove(createLessonSession([play('a')]), 'h5h7');
      const card = mustCard(s);
      expect(card.status).toBe('wrong');
      expect(card.feedback).toBe('Tente de novo.');
      expect(card.retry).toBe('end');
      expect(s.lastFeedbackSound).toBe('wrong');
    });

    it('RN-LS-12: GUIDED_THEORY expõe setas desde o início e exige o lance guiado', () => {
      const s0 = createLessonSession([theory('t')]);
      expect(mustCard(s0).arrows).toEqual([{ from: 'e2', to: 'e4', role: 'good' }]);
      const s1 = submitMove(s0, 'e2e4');
      expect(mustCard(s1).status).toBe('correct');
    });

    it('RN-LS-13: BLUNDER_CHECK aplica o pré-lance (presentedFen/lastMove)', () => {
      const card = mustCard(createLessonSession([blunder('b')]));
      expect(card.presentedFen).toBe(AFTER_E4_FEN);
      expect(card.lastMove).toEqual({ from: 'e2', to: 'e4' });
      expect(card.orientation).toBe('black');
      const s = submitMove(createLessonSession([blunder('b')]), 'e7e5');
      expect(mustCard(s).status).toBe('correct');
    });

    it('RN-LS-14: sem pré-lance, presentedFen = fen e sem lastMove', () => {
      const card = mustCard(createLessonSession([play('a')]));
      expect(card.presentedFen).toBe(SCHOLAR_FEN);
      expect(card.lastMove).toBeUndefined();
    });

    it('RN-LS-15: MULTIPLE_CHOICE não é interativo no tabuleiro e valida o índice', () => {
      const s0 = createLessonSession([choice('c')]);
      expect(mustCard(s0).interactive).toBe(false);
      expect(submitMove(s0, 'e2e4')).toBe(s0);
      expect(mustCard(submitChoice(s0, 1)).status).toBe('correct');
      const wrong = submitChoice(s0, 0);
      expect(mustCard(wrong).status).toBe('wrong');
      expect(wrong.lastFeedbackSound).toBe('wrong');
    });

    it('RN-LS-16: submitChoice é ignorado fora de MULTIPLE_CHOICE', () => {
      const s0 = createLessonSession([play('a')]);
      expect(submitChoice(s0, 0)).toBe(s0);
    });
  });

  describe('submissões inválidas', () => {
    it('RN-LS-20: lance ilegal mantém o estado (mesma referência)', () => {
      const s0 = createLessonSession([play('a')]);
      expect(submitMove(s0, 'a1a8')).toBe(s0);
      expect(submitMove(s0, 'lixo')).toBe(s0);
    });

    it('RN-LS-21: submissão fora de awaiting é ignorada', () => {
      const s1 = submitMove(createLessonSession([play('a')]), 'h5h7');
      expect(submitMove(s1, 'h5f7')).toBe(s1);
      const c1 = submitChoice(createLessonSession([choice('c')]), 1);
      expect(submitChoice(c1, 0)).toBe(c1);
    });

    it('RN-LS-22: operações em sessão concluída são ignoradas', () => {
      const done = continueLesson(submitMove(createLessonSession([play('a')]), 'h5f7'));
      expect(getCurrentCard(done)).toBeNull();
      expect(submitMove(done, 'h5f7')).toBe(done);
      expect(requestHint(done)).toBe(done);
      expect(continueLesson(done)).toBe(done);
    });

    it('RN-LS-23: continueLesson só vale após correct ou wrong', () => {
      const s0 = createLessonSession([play('a')]);
      expect(continueLesson(s0)).toBe(s0);
    });

    it('RN-LS-24: isCorrect explícito sobrepõe a comparação exata', () => {
      const s = submitMove(createLessonSession([play('a')]), 'h5h7', true);
      expect(mustCard(s).status).toBe('correct');
      const s2 = submitMove(createLessonSession([play('a')]), 'h5f7', false);
      expect(mustCard(s2).status).toBe('wrong');
    });
  });

  describe('dicas progressivas', () => {
    it('RN-LS-30: revela hints em ordem, nunca a solução, e esgota', () => {
      let s = createLessonSession([play('a')]);
      s = requestHint(s);
      expect(mustCard(s).revealedHints).toEqual(['Olhe para f7.']);
      s = requestHint(s);
      expect(mustCard(s).revealedHints).toEqual(['Olhe para f7.', 'A dama pode capturar.']);
      expect(mustCard(s).canRequestHint).toBe(false);
      expect(requestHint(s)).toBe(s);
      expect(JSON.stringify(mustCard(s).revealedHints)).not.toContain('h5f7');
    });

    it('RN-LS-31: dicas só em awaiting', () => {
      const s = submitMove(createLessonSession([play('a')]), 'h5f7');
      expect(requestHint(s)).toBe(s);
      expect(mustCard(s).canRequestHint).toBe(false);
    });

    it('RN-LS-32: contador de dicas zera ao trocar de card', () => {
      let s = createLessonSession([play('a'), play('b')]);
      s = requestHint(s);
      s = continueLesson(submitMove(s, 'h5f7'));
      expect(mustCard(s).exercise.exercise_id).toBe('b');
      expect(mustCard(s).revealedHints).toEqual([]);
    });

    it('RN-LS-33: sem hints, canRequestHint é false', () => {
      const s = createLessonSession([make({ exercise_id: 'x', hints: [] })]);
      expect(mustCard(s).canRequestHint).toBe(false);
      expect(requestHint(s)).toBe(s);
    });
  });

  describe('fila e re-enfileiramento', () => {
    it('RN-LS-03: erro em PLAY_MOVE re-enfileira no fim', () => {
      let s = createLessonSession([play('a'), play('b')]);
      s = continueLesson(submitMove(s, 'h5h7'));
      expect(mustCard(s).exercise.exercise_id).toBe('b');
      s = continueLesson(submitMove(s, 'h5f7'));
      const card = mustCard(s);
      expect(card.exercise.exercise_id).toBe('a');
      expect(card.status).toBe('awaiting');
      s = continueLesson(submitMove(s, 'h5f7'));
      expect(getCurrentCard(s)).toBeNull();
    });

    it('RN-LS-04: erro em BLUNDER_CHECK e MULTIPLE_CHOICE re-enfileira no fim', () => {
      let s = createLessonSession([blunder('b'), choice('c'), play('p')]);
      s = continueLesson(submitMove(s, 'a7a6'));
      expect(mustCard(s).exercise.exercise_id).toBe('c');
      s = continueLesson(submitChoice(s, 0));
      expect(mustCard(s).exercise.exercise_id).toBe('p');
      s = continueLesson(submitMove(s, 'h5f7'));
      expect(mustCard(s).exercise.exercise_id).toBe('b');
      s = continueLesson(submitMove(s, 'e7e5'));
      expect(mustCard(s).exercise.exercise_id).toBe('c');
    });

    it('RN-LS-05: erro em GUIDED_THEORY permanece na frente e volta a awaiting', () => {
      let s = createLessonSession([theory('t'), play('p')]);
      s = continueLesson(submitMove(s, 'd2d4'));
      const card = mustCard(s);
      expect(card.exercise.exercise_id).toBe('t');
      expect(card.status).toBe('awaiting');
      expect(card.feedback).toBeUndefined();
      s = continueLesson(submitMove(s, 'e2e4'));
      expect(mustCard(s).exercise.exercise_id).toBe('p');
    });

    it('RN-LS-06: sessão só conclui com a fila vazia', () => {
      let s = createLessonSession([play('a')]);
      expect(getLessonSummary(s).completed).toBe(false);
      s = continueLesson(submitMove(s, 'h5h7'));
      expect(getLessonSummary(s).completed).toBe(false);
      s = continueLesson(submitMove(s, 'h5f7'));
      expect(getLessonSummary(s).completed).toBe(true);
    });
  });

  describe('modo placement', () => {
    const five = (): Exercise[] => ['a', 'b', 'c', 'd', 'e'].map(play);

    it('RN-LS-40: erro consome o card sem re-enfileirar', () => {
      let s = createLessonSession([play('a'), play('b')], { mode: 'placement' });
      const wrong = submitMove(s, 'h5h7');
      expect(mustCard(wrong).retry).toBe('none');
      s = continueLesson(wrong);
      expect(mustCard(s).exercise.exercise_id).toBe('b');
      s = continueLesson(submitMove(s, 'h5f7'));
      expect(getCurrentCard(s)).toBeNull();
    });

    it('RN-LS-41: 4/5 (80%) passa', () => {
      let s = createLessonSession(five(), { mode: 'placement' });
      for (let i = 0; i < 5; i += 1) {
        s = continueLesson(submitMove(s, i === 0 ? 'h5h7' : 'h5f7'));
      }
      expect(getLessonSummary(s)).toMatchObject({
        completed: true,
        firstTryCorrect: 4,
        accuracyPercent: 80,
        passed: true,
        mistakesCount: 1,
        missedExerciseIds: ['a'],
      });
    });

    it('RN-LS-42: 3/5 (60%) não passa', () => {
      let s = createLessonSession(five(), { mode: 'placement' });
      for (let i = 0; i < 5; i += 1) {
        s = continueLesson(submitMove(s, i < 2 ? 'h5h7' : 'h5f7'));
      }
      const sum = getLessonSummary(s);
      expect(sum.accuracyPercent).toBe(60);
      expect(sum.passed).toBe(false);
    });

    it('RN-LS-43: minAccuracyPercent customizado é respeitado', () => {
      let s = createLessonSession(five(), { mode: 'placement', minAccuracyPercent: 60 });
      for (let i = 0; i < 5; i += 1) {
        s = continueLesson(submitMove(s, i < 2 ? 'h5h7' : 'h5f7'));
      }
      expect(getLessonSummary(s).passed).toBe(true);
    });

    it('RN-LS-44: placement incompleto não passa', () => {
      const s = createLessonSession(five(), { mode: 'placement' });
      expect(getLessonSummary(s).passed).toBe(false);
    });
  });

  describe('resumo', () => {
    it('RN-LS-50: acerto após erro não conta como primeira tentativa; erros somam', () => {
      let s = createLessonSession([play('a'), play('b')]);
      s = continueLesson(submitMove(s, 'h5h7'));
      s = continueLesson(submitMove(s, 'h5f7'));
      s = continueLesson(submitMove(s, 'h5h7'));
      s = continueLesson(submitMove(s, 'h5f7'));
      expect(getLessonSummary(s)).toEqual({
        totalExercises: 2,
        firstTryCorrect: 1,
        accuracyPercent: 50,
        mistakesCount: 2,
        missedExerciseIds: ['a'],
        completed: true,
        passed: true,
      });
    });

    it('RN-LS-51: missedExerciseIds deduplicado, na ordem do primeiro erro', () => {
      let s = createLessonSession([play('a'), play('b')]);
      s = continueLesson(submitMove(s, 'h5h7'));
      s = continueLesson(submitMove(s, 'h5h7'));
      s = continueLesson(submitMove(s, 'h5h7'));
      expect(getLessonSummary(s).missedExerciseIds).toEqual(['a', 'b']);
    });

    it('RN-LS-52: lição normal passa ao concluir, independentemente da precisão', () => {
      let s = createLessonSession([play('a')]);
      s = continueLesson(submitMove(s, 'h5h7'));
      s = continueLesson(submitMove(s, 'h5f7'));
      const sum = getLessonSummary(s);
      expect(sum.accuracyPercent).toBe(0);
      expect(sum.passed).toBe(true);
    });
  });

  describe('evaluateMoveAnswer', () => {
    const ex = play('a');

    it('RN-LS-60: sem validator usa comparação UCI exata', async () => {
      await expect(evaluateMoveAnswer(ex, 'h5f7')).resolves.toBe(true);
      await expect(evaluateMoveAnswer(ex, 'H5F7')).resolves.toBe(true);
      await expect(evaluateMoveAnswer(ex, 'h5h7')).resolves.toBe(false);
    });

    it('RN-LS-61: validator síncrono é consultado só quando a exata falha, com o presentedFen', async () => {
      const spy = vi.fn(() => true);
      const validator: AlternativeMoveValidatorPort = { isEquivalentWinningMove: spy };
      await expect(evaluateMoveAnswer(ex, 'h5f7', validator)).resolves.toBe(true);
      expect(spy).not.toHaveBeenCalled();
      await expect(evaluateMoveAnswer(ex, 'h5h7', validator)).resolves.toBe(true);
      expect(spy).toHaveBeenCalledWith(SCHOLAR_FEN, 'h5h7', ['h5f7']);
    });

    it('RN-LS-62: validator assíncrono é aguardado; false mantém erro', async () => {
      const validator: AlternativeMoveValidatorPort = {
        isEquivalentWinningMove: async () => false,
      };
      await expect(evaluateMoveAnswer(ex, 'h5h7', validator)).resolves.toBe(false);
      const yes: AlternativeMoveValidatorPort = { isEquivalentWinningMove: async () => true };
      await expect(evaluateMoveAnswer(ex, 'h5h7', yes)).resolves.toBe(true);
    });

    it('RN-LS-63: validator sem o método opcional equivale a ausente', async () => {
      await expect(evaluateMoveAnswer(ex, 'h5h7', {})).resolves.toBe(false);
    });

    it('RN-LS-64: validator recebe o FEN pós pré-lance', async () => {
      const spy = vi.fn(() => false);
      await evaluateMoveAnswer(blunder('b'), 'a7a6', { isEquivalentWinningMove: spy });
      expect(spy).toHaveBeenCalledWith(AFTER_E4_FEN, 'a7a6', ['e7e5']);
    });

    it('RN-LS-65: resultado do validator pode ser passado a submitMove', async () => {
      const validator: AlternativeMoveValidatorPort = { isEquivalentWinningMove: () => true };
      const ok = await evaluateMoveAnswer(ex, 'h5h7', validator);
      const s = submitMove(createLessonSession([ex]), 'h5h7', ok);
      expect(mustCard(s).status).toBe('correct');
    });
  });

  describe('promoção UCI', () => {
    const promo = make({ exercise_id: 'p', fen: PROMO_FEN, solution_uci: ['e7e8n'] });

    it('RN-LS-70: subpromoção e7e8n é correta quando é a solução', () => {
      const s = submitMove(createLessonSession([promo]), 'e7e8n');
      expect(mustCard(s).status).toBe('correct');
    });

    it('RN-LS-71: promoção diferente (e7e8q) é lance legal porém errado', () => {
      const s = submitMove(createLessonSession([promo]), 'e7e8q');
      expect(mustCard(s).status).toBe('wrong');
    });

    it('RN-LS-72: promoção sem peça (e7e8) é ignorada como incompleta', () => {
      const s0 = createLessonSession([promo]);
      expect(submitMove(s0, 'e7e8')).toBe(s0);
    });

    it('RN-LS-73: promoção em maiúsculas é canonizada', () => {
      const s = submitMove(createLessonSession([promo]), 'E7E8N');
      expect(mustCard(s).status).toBe('correct');
    });
  });

  describe('revisão: retry, feedbackSeq, validação, progresso, placement', () => {
    it('RN-LS-90: retry é now para GUIDED_THEORY errado em lição e end para os demais', () => {
      const t = submitMove(createLessonSession([theory('t')]), 'd2d4');
      expect(mustCard(t).retry).toBe('now');
      const p = submitMove(createLessonSession([play('a')]), 'h5h7');
      expect(mustCard(p).retry).toBe('end');
      const ok = submitMove(createLessonSession([play('a')]), 'h5f7');
      expect(mustCard(ok).retry).toBe('none');
      expect('willRetry' in mustCard(p)).toBe(false);
    });

    it('RN-LS-91: dois acertos seguidos são distinguíveis (som limpo + feedbackSeq)', () => {
      let s = createLessonSession([play('a'), play('b')]);
      expect(s.feedbackSeq).toBe(0);
      s = submitMove(s, 'h5f7');
      expect(s.lastFeedbackSound).toBe('correct');
      expect(s.feedbackSeq).toBe(1);
      s = continueLesson(s);
      expect(s.lastFeedbackSound).toBeNull();
      expect(s.feedbackSeq).toBe(1);
      s = submitMove(s, 'h5f7');
      expect(s.lastFeedbackSound).toBe('correct');
      expect(s.feedbackSeq).toBe(2);
      s = submitMove(continueLesson(s), 'h5h7');
      expect(s.feedbackSeq).toBe(2);
    });

    it('RN-LS-92: feedbackSeq também incrementa em erro', () => {
      const s = submitMove(createLessonSession([play('a')]), 'h5h7');
      expect(s.feedbackSeq).toBe(1);
      expect(s.lastFeedbackSound).toBe('wrong');
    });

    it('RN-LS-93: MULTIPLE_CHOICE sem choices ou sem índice lança erro citando o exercise_id', () => {
      const noChoices = make({
        exercise_id: 'mc-sem-choices',
        type: 'MULTIPLE_CHOICE',
        fen: START_FEN,
        solution_uci: ['e2e4'],
      });
      expect(() => createLessonSession([noChoices])).toThrow(/mc-sem-choices/);
      const noIndex = make({
        exercise_id: 'mc-sem-indice',
        type: 'MULTIPLE_CHOICE',
        fen: START_FEN,
        solution_uci: ['e2e4'],
        choices: ['A', 'B'],
      });
      expect(() => createLessonSession([noIndex])).toThrow(/mc-sem-indice/);
    });

    it('RN-LS-94: correct_choice_index fora do range lança erro citando o exercise_id', () => {
      const bad = make({
        exercise_id: 'mc-fora',
        type: 'MULTIPLE_CHOICE',
        fen: START_FEN,
        solution_uci: [],
        choices: ['A', 'B'],
        correct_choice_index: 2,
      });
      expect(() => createLessonSession([bad])).toThrow(/mc-fora/);
    });

    it('RN-LS-95: getLessonProgress só avança em resolução definitiva (lição)', () => {
      let s = createLessonSession([play('a'), play('b')]);
      expect(getLessonProgress(s)).toEqual({ done: 0, total: 2 });
      s = continueLesson(submitMove(s, 'h5h7'));
      expect(getLessonProgress(s)).toEqual({ done: 0, total: 2 });
      s = continueLesson(submitMove(s, 'h5f7'));
      expect(getLessonProgress(s)).toEqual({ done: 1, total: 2 });
      s = continueLesson(submitMove(s, 'h5f7'));
      expect(getLessonProgress(s)).toEqual({ done: 2, total: 2 });
    });

    it('RN-LS-96: em placement o erro também avança o progresso', () => {
      let s = createLessonSession([play('a'), play('b')], { mode: 'placement' });
      s = continueLesson(submitMove(s, 'h5h7'));
      expect(getLessonProgress(s)).toEqual({ done: 1, total: 2 });
    });

    it('RN-LS-97: GUIDED_THEORY errado em lição não avança o progresso', () => {
      const s = continueLesson(submitMove(createLessonSession([theory('t')]), 'd2d4'));
      expect(getLessonProgress(s)).toEqual({ done: 0, total: 1 });
    });

    it('RN-LS-98: placement desabilita dicas', () => {
      const s = createLessonSession([play('a')], { mode: 'placement' });
      expect(mustCard(s).canRequestHint).toBe(false);
      expect(requestHint(s)).toBe(s);
    });

    it('RN-LS-99: placement com GUIDED_THEORY errado consome o card sem repetir', () => {
      let s = createLessonSession([theory('t'), play('p')], { mode: 'placement' });
      s = submitMove(s, 'd2d4');
      expect(mustCard(s).retry).toBe('none');
      s = continueLesson(s);
      expect(mustCard(s).exercise.exercise_id).toBe('p');
      expect(getLessonSummary(s).missedExerciseIds).toEqual(['t']);
    });

    it('RN-LS-100: evaluateMoveAnswer lance ilegal é false sem chamar o validator', async () => {
      const spy = vi.fn(() => true);
      await expect(
        evaluateMoveAnswer(play('a'), 'a1a8', { isEquivalentWinningMove: spy })
      ).resolves.toBe(false);
      await expect(
        evaluateMoveAnswer(play('a'), 'lixo', { isEquivalentWinningMove: spy })
      ).resolves.toBe(false);
      expect(spy).not.toHaveBeenCalled();
    });

    it('RN-LS-101: evaluateMoveAnswer passa ao validator o UCI canônico', async () => {
      const spy = vi.fn(() => true);
      await evaluateMoveAnswer(play('a'), 'H5H7', { isEquivalentWinningMove: spy });
      expect(spy).toHaveBeenCalledWith(SCHOLAR_FEN, 'h5h7', ['h5f7']);
    });
  });

  describe('imutabilidade e determinismo', () => {
    it('RN-LS-80: nenhuma operação muta estado/exercícios congelados', () => {
      const exercises = deepFreeze([play('a'), theory('t'), choice('c'), blunder('b')]);
      let s = deepFreeze(createLessonSession(exercises));
      const step = (next: LessonSessionState): LessonSessionState => deepFreeze(next);
      s = step(requestHint(s));
      s = step(submitMove(s, 'h5h7'));
      s = step(continueLesson(s));
      s = step(submitMove(s, 'e2e4'));
      s = step(continueLesson(s));
      s = step(submitChoice(s, 0));
      s = step(continueLesson(s));
      expect(() => getLessonSummary(s)).not.toThrow();
      expect(() => getCurrentCard(s)).not.toThrow();
    });

    it('RN-LS-81: estado anterior permanece intacto após transição', () => {
      const s0 = createLessonSession([play('a')]);
      const before = JSON.stringify(s0);
      submitMove(s0, 'h5h7');
      requestHint(s0);
      expect(JSON.stringify(s0)).toBe(before);
    });

    it('RN-LS-82: mesma entrada produz mesmo resultado', () => {
      const run = () => {
        let s = createLessonSession([play('a'), choice('c')]);
        s = continueLesson(submitMove(s, 'h5h7'));
        s = continueLesson(submitChoice(s, 1));
        s = continueLesson(submitMove(s, 'h5f7'));
        return getLessonSummary(s);
      };
      expect(run()).toEqual(run());
    });
  });
});

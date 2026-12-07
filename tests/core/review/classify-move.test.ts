/**
 * Spec RED da Fase B (PR 4.1): o módulo `@/core/review/classify-move` ainda NÃO existe.
 * Este arquivo falha até a implementação: classificação de lances (RN09/RN10), extração de
 * puzzles de retentativa e montagem do relatório de revisão de partida.
 *
 * Convenção: scoreBefore/scoreAfter estão sempre na perspectiva de QUEM JOGOU.
 */
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { DEFAULT_START_FEN, applyChessMove } from '@/core/chess/chess-engine-rules';
import {
  buildGameReviewReport,
  classifyMove,
  extractRetryPuzzles,
  type ClassifyMoveInput,
} from '@/core/review/classify-move';
import {
  GameReviewReportSchema,
  type EngineScore,
  type MoveClassification,
  type MultiPvLine,
  type ReviewedMove,
} from '@/contracts';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function winPercentOf(cp: number): number {
  const clamped = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

function cp(value: number): EngineScore {
  return { type: 'cp', value };
}

function mate(value: number): EngineScore {
  return { type: 'mate', value };
}

function line(multipv: number, value: number, uci = 'b1c3'): MultiPvLine {
  return { multipv, depth: 20, score: cp(value), pvUci: [uci] };
}

function play(fen: string, uci: string): { fenAfter: string; san: string } {
  const result = applyChessMove(fen, uci);
  if (!result.ok) throw new Error(`Fixture inválida: ${uci} em ${fen}`);
  return { fenAfter: result.fen, san: result.san };
}

function playLine(fen: string, ucis: readonly string[]): string {
  return ucis.reduce((current, uci) => play(current, uci).fenAfter, fen);
}

// Posição fora do livro (1.a4 h5 2.h4 a5), lance quieto 3.Nc3 sem entregar peça.
const QUIET_FEN_BEFORE = playLine(DEFAULT_START_FEN, ['a2a4', 'h7h5', 'h2h4', 'a7a5']);
const QUIET_PLAY = play(QUIET_FEN_BEFORE, 'b1c3');

// Sacrifício: Bc4 em casa atacada pelo peão preto d5 (peça de valor 3 perdida por um peão).
const SACRIFICE_FEN_BEFORE = '4k3/8/8/3p4/8/8/4B3/4K3 w - - 0 1';
const SACRIFICE_PLAY = play(SACRIFICE_FEN_BEFORE, 'e2c4');
// Controle sem sacrifício: Bf3 (casa não atacada).
const SAFE_BISHOP_PLAY = play(SACRIFICE_FEN_BEFORE, 'e2f3');

function quietInput(overrides: Partial<ClassifyMoveInput> = {}): ClassifyMoveInput {
  return {
    fenBefore: QUIET_FEN_BEFORE,
    fenAfter: QUIET_PLAY.fenAfter,
    playedUci: 'b1c3',
    playedSan: QUIET_PLAY.san,
    mover: 'w',
    bestMoveUci: 'g1f3',
    scoreBefore: cp(0),
    scoreAfter: cp(0),
    ...overrides,
  };
}

function sacrificeInput(overrides: Partial<ClassifyMoveInput> = {}): ClassifyMoveInput {
  return {
    fenBefore: SACRIFICE_FEN_BEFORE,
    fenAfter: SACRIFICE_PLAY.fenAfter,
    playedUci: 'e2c4',
    playedSan: SACRIFICE_PLAY.san,
    mover: 'w',
    bestMoveUci: 'e2c4',
    scoreBefore: cp(300),
    scoreAfter: cp(300),
    ...overrides,
  };
}

function makeReviewedMove(overrides: Partial<ReviewedMove> = {}): ReviewedMove {
  return {
    ply: 1,
    moveNumber: 1,
    mover: 'w',
    fenBefore: DEFAULT_START_FEN,
    fenAfter: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    playedUci: 'e2e4',
    playedSan: 'e4',
    bestMoveUci: 'd2d4',
    scoreBefore: cp(0),
    scoreAfter: cp(0),
    winPercentBefore: 50,
    winPercentAfter: 50,
    deltaWin: 0,
    accuracy: 100,
    classification: 'good',
    explanationPtBr: 'Lance razoável, sem grandes perdas.',
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Fixtures: provas de que as posições são o que dizem ser
// ---------------------------------------------------------------------------

describe('fixtures de classificação são posições reais e verificadas', () => {
  it('lance quieto 3.Nc3 não deixa a peça atacada', () => {
    expect(new Chess(QUIET_PLAY.fenAfter).isAttacked('c3', 'b')).toBe(false);
  });

  it('Bc4 é um sacrifício real: peão preto captura o bispo', () => {
    const after = new Chess(SACRIFICE_PLAY.fenAfter);
    expect(after.isAttacked('c4', 'b')).toBe(true);
    const captures = after
      .moves({ verbose: true })
      .filter((m) => m.to === 'c4' && m.piece === 'p' && m.captured === 'b');
    expect(captures).toHaveLength(1);
  });

  it('Bf3 (controle) não é atacado pelo adversário', () => {
    expect(new Chess(SAFE_BISHOP_PLAY.fenAfter).isAttacked('f3', 'b')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Limiares por deltaWin
// ---------------------------------------------------------------------------

describe('classifyMove — limiares de deltaWin (lance quieto, fora do livro)', () => {
  const cases: ReadonlyArray<{
    nome: string;
    afterCp: number;
    best: string | null;
    esperado: MoveClassification;
  }> = [
    { nome: 'delta ~0.2 => best', afterCp: -2, best: 'g1f3', esperado: 'best' },
    { nome: 'delta ~3 => good', afterCp: -35, best: 'g1f3', esperado: 'good' },
    { nome: 'delta ~8 => inaccuracy', afterCp: -85, best: 'g1f3', esperado: 'inaccuracy' },
    { nome: 'delta ~15 => mistake', afterCp: -170, best: 'g1f3', esperado: 'mistake' },
    { nome: 'delta ~31 => blunder', afterCp: -400, best: 'g1f3', esperado: 'blunder' },
  ];

  for (const c of cases) {
    it(`RN10_${c.nome}`, () => {
      const result = classifyMove(quietInput({ scoreAfter: cp(c.afterCp), bestMoveUci: c.best }));
      const expectedDelta = Math.max(0, winPercentOf(0) - winPercentOf(c.afterCp));

      expect(result.classification).toBe(c.esperado);
      expect(result.winPercentBefore).toBeCloseTo(winPercentOf(0), 5);
      expect(result.winPercentAfter).toBeCloseTo(winPercentOf(c.afterCp), 5);
      expect(result.deltaWin).toBeCloseTo(expectedDelta, 5);
      expect(result.isSacrifice).toBe(false);
    });
  }

  it('lance igual ao melhor da engine é best mesmo com delta maior que 0.5', () => {
    const result = classifyMove(
      quietInput({ playedUci: 'b1c3', bestMoveUci: 'b1c3', scoreAfter: cp(-35) })
    );
    expect(result.deltaWin).toBeGreaterThan(2);
    expect(result.classification).toBe('best');
  });

  it('deltaWin nunca é negativo quando o lance melhora a avaliação', () => {
    const result = classifyMove(quietInput({ scoreBefore: cp(0), scoreAfter: cp(150) }));
    expect(result.deltaWin).toBe(0);
    expect(result.classification).toBe('best');
  });

  it('accuracy é 100 com deltaWin 0 e diminui nas classes piores', () => {
    const accuracies = [0, -35, -85, -170, -400].map(
      (afterCp) => classifyMove(quietInput({ scoreAfter: cp(afterCp) })).accuracy
    );
    expect(accuracies[0]).toBe(100);
    for (let i = 1; i < accuracies.length; i += 1) {
      expect(accuracies[i]).toBeLessThan(accuracies[i - 1] as number);
    }
    expect(accuracies[accuracies.length - 1]).toBeGreaterThanOrEqual(0);
  });
});

// ---------------------------------------------------------------------------
// Mate
// ---------------------------------------------------------------------------

describe('classifyMove — override de mate', () => {
  it('RN10_perder_posicao_para_mate_forcado_e_blunder_mesmo_com_delta_pequeno', () => {
    const result = classifyMove(quietInput({ scoreBefore: cp(-900), scoreAfter: mate(-3) }));
    expect(result.deltaWin).toBeLessThan(5);
    expect(result.classification).toBe('blunder');
  });

  it('já estar levando mate (mate -5 => mate -3) não aciona o override', () => {
    const result = classifyMove(quietInput({ scoreBefore: mate(-5), scoreAfter: mate(-3) }));
    expect(result.deltaWin).toBe(0);
    expect(result.classification).toBe('best');
  });
});

// ---------------------------------------------------------------------------
// Livro
// ---------------------------------------------------------------------------

describe('classifyMove — livro de aberturas', () => {
  it('RN10_e4_na_posicao_inicial_e_book_mesmo_com_delta_ate_3', () => {
    const e4 = play(DEFAULT_START_FEN, 'e2e4');
    const result = classifyMove({
      fenBefore: DEFAULT_START_FEN,
      fenAfter: e4.fenAfter,
      playedUci: 'e2e4',
      playedSan: e4.san,
      mover: 'w',
      bestMoveUci: 'd2d4',
      scoreBefore: cp(30),
      scoreAfter: cp(-5),
    });
    expect(result.deltaWin).toBeGreaterThan(0);
    expect(result.deltaWin).toBeLessThanOrEqual(3.5);
    expect(result.classification).toBe('book');
  });
});

// ---------------------------------------------------------------------------
// Brilhante
// ---------------------------------------------------------------------------

describe('classifyMove — brilhante (sacrifício real)', () => {
  it('RN10_sacrificio_que_mantem_vantagem_e_brilhante_mesmo_sendo_o_melhor_lance', () => {
    const result = classifyMove(sacrificeInput());
    expect(result.isSacrifice).toBe(true);
    expect(result.winPercentAfter).toBeGreaterThanOrEqual(65);
    expect(result.classification).toBe('brilliant');
  });

  it('sacrifício com delta pequeno (<=2) e lance diferente do melhor continua brilhante', () => {
    const result = classifyMove(
      sacrificeInput({ bestMoveUci: 'e1d2', scoreBefore: cp(310), scoreAfter: cp(300) })
    );
    expect(result.deltaWin).toBeLessThanOrEqual(2);
    expect(result.classification).toBe('brilliant');
  });

  it('sacrifício que leva a mate a favor é brilhante', () => {
    const result = classifyMove(sacrificeInput({ scoreBefore: mate(4), scoreAfter: mate(4) }));
    expect(result.classification).toBe('brilliant');
    expect(result.isSacrifice).toBe(true);
  });

  it('controle: mesmo sacrifício com deltaWin > 20 é blunder, não brilhante', () => {
    const result = classifyMove(sacrificeInput({ scoreBefore: cp(300), scoreAfter: cp(-100) }));
    expect(result.deltaWin).toBeGreaterThan(20);
    expect(result.classification).toBe('blunder');
  });

  it('controle: sacrifício com avaliação final igual (winPercentAfter < 65) não é brilhante', () => {
    const result = classifyMove(sacrificeInput({ scoreBefore: cp(0), scoreAfter: cp(0) }));
    expect(result.winPercentAfter).toBeLessThan(65);
    expect(result.isSacrifice).toBe(true);
    expect(result.classification).not.toBe('brilliant');
  });

  it('controle: melhor lance quieto com avaliação forte é best, sem sacrifício', () => {
    const result = classifyMove({
      fenBefore: SACRIFICE_FEN_BEFORE,
      fenAfter: SAFE_BISHOP_PLAY.fenAfter,
      playedUci: 'e2f3',
      playedSan: SAFE_BISHOP_PLAY.san,
      mover: 'w',
      bestMoveUci: 'e2f3',
      scoreBefore: cp(300),
      scoreAfter: cp(300),
    });
    expect(result.isSacrifice).toBe(false);
    expect(result.classification).toBe('best');
  });
});

// ---------------------------------------------------------------------------
// Ótimo (único lance)
// ---------------------------------------------------------------------------

describe('classifyMove — great (único lance)', () => {
  it('RN10_unico_lance_bom_com_gap_grande_e_great', () => {
    const result = classifyMove(
      quietInput({
        playedUci: 'b1c3',
        bestMoveUci: 'b1c3',
        scoreBefore: cp(300),
        scoreAfter: cp(300),
        topLinesBefore: [line(1, 300), line(2, -50, 'g1f3')],
      })
    );
    expect(result.isOnlyMove).toBe(true);
    expect(result.classification).toBe('great');
  });

  it('RN10_unico_lance_com_queda_de_ate_2_pontos_de_win_percent_e_great', () => {
    const result = classifyMove(
      quietInput({
        playedUci: 'b1c3',
        bestMoveUci: 'b1c3',
        scoreBefore: cp(300),
        scoreAfter: cp(285),
        topLinesBefore: [line(1, 300), line(2, -50, 'g1f3')],
      })
    );
    expect(result.isOnlyMove).toBe(true);
    expect(result.deltaWin).toBeGreaterThan(0.5);
    expect(result.deltaWin).toBeLessThanOrEqual(2);
    expect(result.classification).toBe('great');
  });

  it('gap pequeno entre as duas melhores linhas => best, não único lance', () => {
    const result = classifyMove(
      quietInput({
        playedUci: 'b1c3',
        bestMoveUci: 'b1c3',
        scoreBefore: cp(300),
        scoreAfter: cp(300),
        topLinesBefore: [line(1, 300), line(2, 250, 'g1f3')],
      })
    );
    expect(result.isOnlyMove).toBe(false);
    expect(result.classification).toBe('best');
  });

  it('com uma única linha, isOnlyMove é false', () => {
    const result = classifyMove(
      quietInput({
        playedUci: 'b1c3',
        bestMoveUci: 'b1c3',
        scoreBefore: cp(300),
        scoreAfter: cp(300),
        topLinesBefore: [line(1, 300)],
      })
    );
    expect(result.isOnlyMove).toBe(false);
    expect(result.classification).toBe('best');
  });

  it('sem topLinesBefore, isOnlyMove é false', () => {
    expect(classifyMove(quietInput()).isOnlyMove).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Explicação
// ---------------------------------------------------------------------------

describe('classifyMove — explanationPtBr', () => {
  const e4 = play(DEFAULT_START_FEN, 'e2e4');
  const scenarios: ReadonlyArray<{ esperado: MoveClassification; input: ClassifyMoveInput }> = [
    {
      esperado: 'book',
      input: {
        fenBefore: DEFAULT_START_FEN,
        fenAfter: e4.fenAfter,
        playedUci: 'e2e4',
        playedSan: e4.san,
        mover: 'w',
        bestMoveUci: 'e2e4',
        scoreBefore: cp(30),
        scoreAfter: cp(30),
      },
    },
    { esperado: 'brilliant', input: sacrificeInput() },
    {
      esperado: 'great',
      input: quietInput({
        playedUci: 'b1c3',
        bestMoveUci: 'b1c3',
        scoreBefore: cp(300),
        scoreAfter: cp(300),
        topLinesBefore: [line(1, 300), line(2, -50, 'g1f3')],
      }),
    },
    { esperado: 'best', input: quietInput({ scoreAfter: cp(-2) }) },
    { esperado: 'good', input: quietInput({ scoreAfter: cp(-35) }) },
    { esperado: 'inaccuracy', input: quietInput({ scoreAfter: cp(-85) }) },
    { esperado: 'mistake', input: quietInput({ scoreAfter: cp(-170) }) },
    { esperado: 'blunder', input: quietInput({ scoreAfter: cp(-400) }) },
  ];

  for (const s of scenarios) {
    it(`gera texto pt-BR não vazio para ${s.esperado}`, () => {
      const result = classifyMove(s.input);
      expect(result.classification).toBe(s.esperado);
      expect(result.explanationPtBr.trim().length).toBeGreaterThanOrEqual(10);
    });
  }
});

// ---------------------------------------------------------------------------
// extractRetryPuzzles
// ---------------------------------------------------------------------------

describe('extractRetryPuzzles', () => {
  const included1 = makeReviewedMove({
    ply: 1,
    mover: 'w',
    fenBefore: DEFAULT_START_FEN,
    playedUci: 'e2e4',
    playedSan: 'e4',
    bestMoveUci: 'd2d4',
    classification: 'blunder',
    explanationPtBr: 'Erro grave: perdeu a vantagem.',
  });
  const opponentBlunder = makeReviewedMove({ ply: 2, mover: 'b', classification: 'blunder' });
  const noBest = makeReviewedMove({
    ply: 3,
    mover: 'w',
    classification: 'mistake',
    bestMoveUci: null,
  });
  const sameAsBest = makeReviewedMove({
    ply: 5,
    mover: 'w',
    classification: 'mistake',
    playedUci: 'g1f3',
    bestMoveUci: 'g1f3',
  });
  const goodMove = makeReviewedMove({ ply: 7, mover: 'w', classification: 'good' });
  const inaccuracy = makeReviewedMove({ ply: 9, mover: 'w', classification: 'inaccuracy' });
  const included2 = makeReviewedMove({
    ply: 11,
    mover: 'w',
    playedUci: 'a2a3',
    playedSan: 'a3',
    bestMoveUci: 'g1f3',
    classification: 'mistake',
    explanationPtBr: 'Imprecisão grande: havia algo melhor.',
  });

  it('inclui só mistake/blunder do jogador com melhor lance diferente, ordenado por ply', () => {
    const shuffled = [
      included2,
      opponentBlunder,
      noBest,
      goodMove,
      included1,
      sameAsBest,
      inaccuracy,
    ];
    const puzzles = extractRetryPuzzles(shuffled, 'w');

    expect(puzzles.map((p) => p.id)).toEqual(['retry-ply-1', 'retry-ply-11']);
    expect(puzzles[0]).toEqual({
      id: 'retry-ply-1',
      ply: 1,
      mover: 'w',
      fenBefore: DEFAULT_START_FEN,
      playedUci: 'e2e4',
      playedSan: 'e4',
      bestMoveUci: 'd2d4',
      classification: 'blunder',
      explanationPtBr: 'Erro grave: perdeu a vantagem.',
    });
    expect(puzzles[1]).toMatchObject({
      ply: 11,
      playedUci: 'a2a3',
      playedSan: 'a3',
      bestMoveUci: 'g1f3',
      classification: 'mistake',
      explanationPtBr: 'Imprecisão grande: havia algo melhor.',
    });
  });

  it('exclui erros do adversário e respeita a cor do jogador', () => {
    const asBlack = extractRetryPuzzles([included1, opponentBlunder], 'b');
    expect(asBlack.map((p) => p.id)).toEqual(['retry-ply-2']);
    const asWhite = extractRetryPuzzles([opponentBlunder], 'w');
    expect(asWhite).toEqual([]);
  });

  it('ignora bestMoveUci vazio ou só com espaços sem lançar, inclusive em buildGameReviewReport', () => {
    const blank = makeReviewedMove({
      ply: 13,
      mover: 'w',
      classification: 'blunder',
      bestMoveUci: '',
    });
    const whitespace = makeReviewedMove({
      ply: 15,
      mover: 'w',
      classification: 'mistake',
      bestMoveUci: '   ',
    });
    expect(extractRetryPuzzles([blank, whitespace, included1], 'w').map((p) => p.id)).toEqual([
      'retry-ply-1',
    ]);
    expect(() => buildGameReviewReport([blank, whitespace], 'w')).not.toThrow();
    expect(buildGameReviewReport([blank, whitespace], 'w').retryPuzzles).toEqual([]);
  });

  it('retorna lista vazia quando não há erros do jogador', () => {
    expect(extractRetryPuzzles([goodMove, inaccuracy], 'w')).toEqual([]);
    expect(extractRetryPuzzles([], 'w')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// buildGameReviewReport
// ---------------------------------------------------------------------------

describe('buildGameReviewReport', () => {
  const moves: ReviewedMove[] = [
    makeReviewedMove({ ply: 1, mover: 'w', classification: 'best', accuracy: 100 }),
    makeReviewedMove({
      ply: 2,
      mover: 'b',
      classification: 'blunder',
      accuracy: 10,
      deltaWin: 40,
      bestMoveUci: 'e7e5',
      playedUci: 'a7a6',
      playedSan: 'a6',
    }),
    makeReviewedMove({
      ply: 3,
      mover: 'w',
      classification: 'mistake',
      accuracy: 40,
      deltaWin: 15,
      bestMoveUci: 'g1f3',
      playedUci: 'a2a3',
      playedSan: 'a3',
    }),
    makeReviewedMove({ ply: 5, mover: 'w', classification: 'good', accuracy: 90 }),
  ];

  it('preenche as 8 classes com zero e conta lances por lado', () => {
    const report = buildGameReviewReport(moves, 'w');

    expect(report.white.moveCount).toBe(3);
    expect(report.black.moveCount).toBe(1);
    expect(report.white.counts).toEqual({
      book: 0,
      brilliant: 0,
      great: 0,
      best: 1,
      good: 1,
      inaccuracy: 0,
      mistake: 1,
      blunder: 0,
    });
    expect(report.black.counts).toEqual({
      book: 0,
      brilliant: 0,
      great: 0,
      best: 0,
      good: 0,
      inaccuracy: 0,
      mistake: 0,
      blunder: 1,
    });
  });

  it('lado com um único lance tem a precisão desse lance', () => {
    expect(buildGameReviewReport(moves, 'w').black.accuracy).toBe(10);
  });

  it('precisão do lado com vários lances fica em [0,100] e penaliza erros (< média)', () => {
    const { accuracy } = buildGameReviewReport(moves, 'w').white;
    expect(accuracy).toBeGreaterThanOrEqual(0);
    expect(accuracy).toBeLessThan((100 + 40 + 90) / 3);
  });

  it('lado sem lances tem precisão 0, contagens zeradas e moveCount 0', () => {
    const onlyWhite = moves.filter((m) => m.mover === 'w');
    const report = buildGameReviewReport(onlyWhite, 'w');
    expect(report.black.accuracy).toBe(0);
    expect(report.black.moveCount).toBe(0);
    expect(Object.values(report.black.counts).every((n) => n === 0)).toBe(true);
    expect(Object.keys(report.black.counts)).toHaveLength(8);
  });

  it('retryPuzzles é igual a extractRetryPuzzles e o relatório passa no schema', () => {
    const report = buildGameReviewReport(moves, 'w');
    expect(report.retryPuzzles).toEqual(extractRetryPuzzles(moves, 'w'));
    expect(report.retryPuzzles.map((p) => p.id)).toEqual(['retry-ply-3']);
    expect(report.moves).toEqual(moves);
    expect(() => GameReviewReportSchema.parse(report)).not.toThrow();

    const empty = buildGameReviewReport([], 'w');
    expect(() => GameReviewReportSchema.parse(empty)).not.toThrow();
    expect(empty.white.accuracy).toBe(0);
    expect(empty.black.accuracy).toBe(0);
  });

  it('não muta a entrada', () => {
    const snapshot = structuredClone(moves);
    buildGameReviewReport(moves, 'w');
    extractRetryPuzzles(moves, 'w');
    expect(moves).toEqual(snapshot);
  });
});

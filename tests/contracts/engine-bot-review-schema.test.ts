import { describe, expect, it } from 'vitest';
import {
  BOT_ASSIST_MODES,
  BOT_MOVE_SOURCES,
  BotAssistModeSchema,
  BotMoveResultSchema,
  BotMoveSourceSchema,
  BotProfileSchema,
  GUILD_BOT_PROFILES,
  type BotChooseMoveOptions,
  type BotPort,
} from '@/contracts/bot-port';
import {
  EngineAnalysisResultSchema,
  EngineScoreSchema,
  MultiPvLineSchema,
  type EngineAnalysisResult,
  type EngineEvaluateOptions,
  type EnginePort,
} from '@/contracts/engine-port';
import {
  ClassificationCountsSchema,
  GameReviewReportSchema,
  MOVE_CLASSIFICATIONS,
  MoveClassificationSchema,
  RetryPuzzleSchema,
  ReviewedMoveSchema,
} from '@/contracts/game-review-schema';
import { TUTOR_IDS } from '@/contracts/trail-schema';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4_FEN = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

function makeLine(overrides: Record<string, unknown> = {}) {
  return {
    multipv: 1,
    depth: 14,
    score: { type: 'cp', value: 30 },
    pvUci: ['e2e4', 'e7e5'],
    ...overrides,
  };
}

function makeMove(overrides: Record<string, unknown> = {}) {
  return {
    ply: 1,
    moveNumber: 1,
    mover: 'w',
    fenBefore: START_FEN,
    fenAfter: AFTER_E4_FEN,
    playedUci: 'e2e4',
    playedSan: 'e4',
    bestMoveUci: 'e2e4',
    scoreBefore: { type: 'cp', value: 30 },
    scoreAfter: { type: 'cp', value: 28 },
    winPercentBefore: 53.3,
    winPercentAfter: 53.1,
    deltaWin: 0.2,
    accuracy: 99.5,
    classification: 'book',
    explanationPtBr: 'Lance de livro da abertura.',
    ...overrides,
  };
}

function makeCounts(overrides: Record<string, unknown> = {}) {
  return {
    book: 1,
    brilliant: 0,
    great: 0,
    best: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
    ...overrides,
  };
}

function makePuzzle(overrides: Record<string, unknown> = {}) {
  return {
    id: 'retry-ply-5',
    ply: 5,
    mover: 'w',
    fenBefore: START_FEN,
    playedUci: 'a2a3',
    playedSan: 'a3',
    bestMoveUci: 'e2e4',
    classification: 'mistake',
    explanationPtBr: 'Havia um lance melhor.',
    ...overrides,
  };
}

describe('EngineScoreSchema', () => {
  it('aceita cp e mate', () => {
    expect(EngineScoreSchema.safeParse({ type: 'cp', value: -120 }).success).toBe(true);
    expect(EngineScoreSchema.safeParse({ type: 'cp', value: 0 }).success).toBe(true);
    expect(EngineScoreSchema.safeParse({ type: 'mate', value: 3 }).success).toBe(true);
    expect(EngineScoreSchema.safeParse({ type: 'mate', value: -2 }).success).toBe(true);
  });

  it('rejeita mate 0', () => {
    expect(EngineScoreSchema.safeParse({ type: 'mate', value: 0 }).success).toBe(false);
  });

  it('rejeita valores não inteiros', () => {
    expect(EngineScoreSchema.safeParse({ type: 'cp', value: 1.5 }).success).toBe(false);
    expect(EngineScoreSchema.safeParse({ type: 'mate', value: 2.5 }).success).toBe(false);
  });

  it('rejeita tipo desconhecido', () => {
    expect(EngineScoreSchema.safeParse({ type: 'wdl', value: 1 }).success).toBe(false);
  });
});

describe('MultiPvLineSchema', () => {
  it('aceita linha válida', () => {
    expect(MultiPvLineSchema.safeParse(makeLine()).success).toBe(true);
  });

  it('rejeita multipv 0', () => {
    expect(MultiPvLineSchema.safeParse(makeLine({ multipv: 0 })).success).toBe(false);
  });

  it('rejeita lance UCI curto em pvUci', () => {
    expect(MultiPvLineSchema.safeParse(makeLine({ pvUci: ['e2e'] })).success).toBe(false);
  });
});

describe('EngineAnalysisResultSchema', () => {
  const base = { fen: START_FEN, depth: 14, bestMoveUci: 'e2e4', lines: [makeLine()] };

  it('aceita resultado válido', () => {
    expect(EngineAnalysisResultSchema.safeParse(base).success).toBe(true);
  });

  it('aceita bestMoveUci nulo', () => {
    expect(
      EngineAnalysisResultSchema.safeParse({ ...base, bestMoveUci: null, lines: [] }).success
    ).toBe(true);
  });

  it('rejeita FEN vazio', () => {
    expect(EngineAnalysisResultSchema.safeParse({ ...base, fen: '' }).success).toBe(false);
  });
});

describe('BotProfileSchema', () => {
  const valid = {
    id: 'pipo',
    name: 'Pipo',
    title: 'o Escudeiro',
    targetElo: 400,
    eloLabel: '250–500 Elo',
    styleSummary: 'Calmo.',
    openingBlurbs: ['Vamos jogar!'],
  };

  it('aceita perfil válido', () => {
    expect(BotProfileSchema.safeParse(valid).success).toBe(true);
  });

  it('rejeita id desconhecido, Elo fora da faixa e blurbs vazios', () => {
    expect(BotProfileSchema.safeParse({ ...valid, id: 'zeca' }).success).toBe(false);
    expect(BotProfileSchema.safeParse({ ...valid, targetElo: 99 }).success).toBe(false);
    expect(BotProfileSchema.safeParse({ ...valid, targetElo: 3501 }).success).toBe(false);
    expect(BotProfileSchema.safeParse({ ...valid, openingBlurbs: [] }).success).toBe(false);
    expect(BotProfileSchema.safeParse({ ...valid, name: '' }).success).toBe(false);
  });
});

describe('GUILD_BOT_PROFILES', () => {
  it('tem exatamente 5 bots na ordem da Guilda', () => {
    expect(GUILD_BOT_PROFILES).toHaveLength(5);
    expect(GUILD_BOT_PROFILES.map((p) => p.id)).toEqual([
      'pipo',
      'mina',
      'bastiao',
      'celina',
      'kael',
    ]);
  });

  it('usa os Elos alvo e as faixas esperadas', () => {
    expect(GUILD_BOT_PROFILES.map((p) => p.targetElo)).toEqual([400, 850, 1250, 1700, 2150]);
    expect(GUILD_BOT_PROFILES.map((p) => p.eloLabel)).toEqual([
      '250–500 Elo',
      '650–1050 Elo',
      '1100–1450 Elo',
      '1550–1850 Elo',
      '2000–2400+ Elo',
    ]);
  });

  it('contém o nome de cada personagem', () => {
    const names = GUILD_BOT_PROFILES.map((p) => p.name);
    expect(names[0]).toContain('Pipo');
    expect(names[1]).toContain('Mina');
    expect(names[2]).toContain('Bastião');
    expect(names[3]).toContain('Celina');
    expect(names[4]).toContain('Kael');
  });

  it('todos os perfis passam no schema', () => {
    for (const profile of GUILD_BOT_PROFILES) {
      expect(BotProfileSchema.safeParse(profile).success).toBe(true);
    }
  });

  it('tem ids únicos iguais ao conjunto TUTOR_IDS', () => {
    const ids = GUILD_BOT_PROFILES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set<string>(ids)).toEqual(new Set<string>(TUTOR_IDS));
  });
});

describe('BotAssistModeSchema e BotMoveSourceSchema', () => {
  it('aceita os modos de assistência', () => {
    expect([...BOT_ASSIST_MODES]).toEqual(['tutor', 'friendly', 'challenge']);
    for (const mode of BOT_ASSIST_MODES) {
      expect(BotAssistModeSchema.safeParse(mode).success).toBe(true);
    }
    expect(BotAssistModeSchema.safeParse('hard').success).toBe(false);
  });

  it('aceita as fontes de lance', () => {
    expect([...BOT_MOVE_SOURCES]).toEqual(['maia2', 'engine-calibrated']);
    for (const source of BOT_MOVE_SOURCES) {
      expect(BotMoveSourceSchema.safeParse(source).success).toBe(true);
    }
    expect(BotMoveSourceSchema.safeParse('stockfish').success).toBe(false);
  });
});

describe('BotMoveResultSchema', () => {
  it('aceita resultado válido', () => {
    expect(BotMoveResultSchema.safeParse({ uci: 'e2e4', source: 'maia2' }).success).toBe(true);
  });

  it('rejeita lance curto ou fonte inválida', () => {
    expect(BotMoveResultSchema.safeParse({ uci: 'e4', source: 'maia2' }).success).toBe(false);
    expect(BotMoveResultSchema.safeParse({ uci: 'e2e4', source: 'x' }).success).toBe(false);
  });
});

describe('MoveClassificationSchema', () => {
  it('tem 8 valores na ordem esperada', () => {
    expect([...MOVE_CLASSIFICATIONS]).toEqual([
      'book',
      'brilliant',
      'great',
      'best',
      'good',
      'inaccuracy',
      'mistake',
      'blunder',
    ]);
    for (const value of MOVE_CLASSIFICATIONS) {
      expect(MoveClassificationSchema.safeParse(value).success).toBe(true);
    }
    expect(MoveClassificationSchema.safeParse('excellent').success).toBe(false);
  });
});

describe('ReviewedMoveSchema', () => {
  it('aceita lance válido, com e sem flags opcionais', () => {
    expect(ReviewedMoveSchema.safeParse(makeMove()).success).toBe(true);
    expect(
      ReviewedMoveSchema.safeParse(makeMove({ isSacrifice: true, isOnlyMove: false })).success
    ).toBe(true);
  });

  it('aceita bestMoveUci nulo', () => {
    expect(ReviewedMoveSchema.safeParse(makeMove({ bestMoveUci: null })).success).toBe(true);
  });

  it('rejeita bestMoveUci vazio e aceita nulo ou UCI válido', () => {
    expect(ReviewedMoveSchema.safeParse(makeMove({ bestMoveUci: '' })).success).toBe(false);
    expect(ReviewedMoveSchema.safeParse(makeMove({ bestMoveUci: null })).success).toBe(true);
    expect(ReviewedMoveSchema.safeParse(makeMove({ bestMoveUci: 'd2d4' })).success).toBe(true);
  });

  it('rejeita winPercent, deltaWin e accuracy fora de 0..100', () => {
    expect(ReviewedMoveSchema.safeParse(makeMove({ winPercentBefore: 100.1 })).success).toBe(false);
    expect(ReviewedMoveSchema.safeParse(makeMove({ winPercentAfter: -1 })).success).toBe(false);
    expect(ReviewedMoveSchema.safeParse(makeMove({ deltaWin: 101 })).success).toBe(false);
    expect(ReviewedMoveSchema.safeParse(makeMove({ deltaWin: -0.1 })).success).toBe(false);
    expect(ReviewedMoveSchema.safeParse(makeMove({ accuracy: 100.5 })).success).toBe(false);
    expect(ReviewedMoveSchema.safeParse(makeMove({ accuracy: -5 })).success).toBe(false);
  });

  it('rejeita ply 0 e flags não booleanas', () => {
    expect(ReviewedMoveSchema.safeParse(makeMove({ ply: 0 })).success).toBe(false);
    expect(ReviewedMoveSchema.safeParse(makeMove({ isSacrifice: 'sim' })).success).toBe(false);
  });
});

describe('RetryPuzzleSchema', () => {
  it('aceita mistake e blunder', () => {
    expect(RetryPuzzleSchema.safeParse(makePuzzle()).success).toBe(true);
    expect(RetryPuzzleSchema.safeParse(makePuzzle({ classification: 'blunder' })).success).toBe(
      true
    );
  });

  it('rejeita classificação inaccuracy', () => {
    expect(RetryPuzzleSchema.safeParse(makePuzzle({ classification: 'inaccuracy' })).success).toBe(
      false
    );
  });
});

describe('ClassificationCountsSchema', () => {
  it('aceita contagens completas', () => {
    expect(ClassificationCountsSchema.safeParse(makeCounts()).success).toBe(true);
  });

  it('rejeita chave ausente', () => {
    const incomplete = Object.fromEntries(
      Object.entries(makeCounts()).filter(([key]) => key !== 'blunder')
    );
    expect(ClassificationCountsSchema.safeParse(incomplete).success).toBe(false);
  });

  it('rejeita contagem negativa', () => {
    expect(ClassificationCountsSchema.safeParse(makeCounts({ mistake: -1 })).success).toBe(false);
  });
});

describe('GameReviewReportSchema', () => {
  it('aceita relatório completo', () => {
    const report = {
      white: { accuracy: 99.5, counts: makeCounts(), moveCount: 1 },
      black: { accuracy: 0, counts: makeCounts({ book: 0 }), moveCount: 0 },
      moves: [makeMove()],
      retryPuzzles: [makePuzzle()],
    };
    expect(GameReviewReportSchema.safeParse(report).success).toBe(true);
  });

  it('rejeita relatório sem lado preto', () => {
    expect(
      GameReviewReportSchema.safeParse({
        white: { accuracy: 50, counts: makeCounts(), moveCount: 1 },
        moves: [],
        retryPuzzles: [],
      }).success
    ).toBe(false);
  });
});

describe('CancellationSignal compatível com AbortSignal', () => {
  it('aceita AbortSignal em EngineEvaluateOptions e BotChooseMoveOptions', () => {
    const controller = new AbortController();
    const engineOpts: EngineEvaluateOptions = { depth: 14, signal: controller.signal };
    const botOpts: BotChooseMoveOptions = { signal: controller.signal };

    expect(engineOpts.signal?.aborted).toBe(false);
    expect(botOpts.signal?.aborted).toBe(false);
    controller.abort();
    expect(engineOpts.signal?.aborted).toBe(true);
    expect(botOpts.signal?.aborted).toBe(true);
  });
});

describe('Fakes tipados contra as portas', () => {
  it('EnginePort fake retorna resultado que passa no schema', async () => {
    const engine: EnginePort = {
      async evaluate(fen: string, options: EngineEvaluateOptions): Promise<EngineAnalysisResult> {
        return {
          fen,
          depth: options.depth,
          bestMoveUci: 'e2e4',
          lines: [
            { multipv: 1, depth: options.depth, score: { type: 'cp', value: 20 }, pvUci: ['e2e4'] },
          ],
        };
      },
      dispose() {},
    };
    const result = await engine.evaluate(START_FEN, { depth: 14, multiPv: 1 });
    expect(EngineAnalysisResultSchema.safeParse(result).success).toBe(true);
    engine.dispose();
  });

  it('BotPort fake retorna lance que passa no schema', async () => {
    const bot: BotPort = {
      async chooseMove() {
        return { uci: 'e2e4', source: 'engine-calibrated' as const };
      },
    };
    const pipo = GUILD_BOT_PROFILES[0];
    if (!pipo) throw new Error('GUILD_BOT_PROFILES vazio');
    const result = await bot.chooseMove(START_FEN, pipo);
    expect(BotMoveResultSchema.safeParse(result).success).toBe(true);
  });
});

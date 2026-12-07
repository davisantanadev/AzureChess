/**
 * Especificação VERMELHA (TDD, PR 4.1 Fase A) para a Fase B.
 * O módulo `@/core/review/alternative-move-evaluator` ainda NÃO existe: esta suíte falha
 * até a implementação da Fase B.
 *
 * Regra de perspectiva UCI: toda pontuação devolvida por `EnginePort.evaluate(fen)` é do ponto de
 * vista do LADO A JOGAR em `fen`. Como o validador avalia o FEN *depois* do lance, o lado a jogar
 * é o OPONENTE de quem moveu. Logo, a pontuação precisa ser invertida (negada) para a perspectiva
 * de quem moveu antes de virar win%: cp -300 em `fenAfter` significa que o mover está +300.
 */
import { describe, expect, it, vi } from 'vitest';
import type {
  EngineAnalysisResult,
  EngineEvaluateOptions,
  EnginePort,
  EngineScore,
} from '@/contracts';
import type { AlternativeMoveValidatorPort } from '@/contracts/alternative-move-validator-port';
import { applyChessMove } from '@/core/chess/chess-engine-rules';
import { createEngineAlternativeMoveValidator } from '@/core/review/alternative-move-evaluator';

// Brancas jogam: e2e4 (esperado) e d2d4 (alternativo), ambos legais e sem mate.
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
// Pretas jogam: e7e5 (esperado) e c7c5 (alternativo), ambos legais e sem mate.
const AFTER_E4_FEN = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
// Mate de corredor: Ta8# mata; Ta7 é outro lance legal sem mate.
const BACK_RANK_FEN = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1';
// Promoção e7e8 (com xeque, sem mate).
const PROMO_FEN = '8/4P2k/8/8/8/8/8/K7 w - - 0 1';

const EXPECTED = 'e2e4';
const CANDIDATE = 'd2d4';

const cp = (value: number): EngineScore => ({ type: 'cp', value });
const mate = (value: number): EngineScore => ({ type: 'mate', value });

function fenAfter(fen: string, uci: string): string {
  const result = applyChessMove(fen, uci);
  if (!result.ok) {
    throw new Error(`Lance de teste ilegal: ${uci} em ${fen}`);
  }
  return result.fen;
}

interface EngineCall {
  fen: string;
  options: EngineEvaluateOptions;
}

type ResultTransform = (result: EngineAnalysisResult) => EngineAnalysisResult;

interface FakeEngine extends EnginePort {
  calls: EngineCall[];
}

function createFakeEngine(
  scoresByFen: Map<string, EngineScore>,
  transform: ResultTransform = (result) => result
): FakeEngine {
  const calls: EngineCall[] = [];
  return {
    calls,
    dispose: vi.fn(),
    evaluate(fen, options) {
      calls.push({ fen, options });
      const score = scoresByFen.get(fen);
      if (!score) {
        return Promise.reject(new Error(`FEN desconhecido no fake: ${fen}`));
      }
      return Promise.resolve(
        transform({
          fen,
          depth: options.depth,
          bestMoveUci: 'a1a2',
          lines: [{ multipv: 1, depth: options.depth, score, pvUci: ['a1a2'] }],
        })
      );
    },
  };
}

function validatorFor(
  engine: EnginePort,
  options?: { depth?: number; maxWinPercentDrop?: number }
) {
  const validator = createEngineAlternativeMoveValidator(engine, options);
  return (fen: string, candidate: string, expected: readonly string[]) =>
    validator.isEquivalentWinningMove(fen, candidate, expected);
}

/** Pontuações (perspectiva do OPONENTE em fenAfter) para candidato e esperado. */
function scores(
  fen: string,
  candidate: string,
  candidateScore: EngineScore,
  expected: string,
  expectedScore: EngineScore
): Map<string, EngineScore> {
  return new Map<string, EngineScore>([
    [fenAfter(fen, candidate), candidateScore],
    [fenAfter(fen, expected), expectedScore],
  ]);
}

describe('posições de teste (sanidade)', () => {
  it('candidato e esperado são legais e sem mate nas posições de avaliação', () => {
    for (const [fen, uci] of [
      [START_FEN, EXPECTED],
      [START_FEN, CANDIDATE],
      [AFTER_E4_FEN, 'e7e5'],
      [AFTER_E4_FEN, 'c7c5'],
    ] as const) {
      const result = applyChessMove(fen, uci);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.state.status).not.toBe('checkmate');
      }
    }
  });

  it('Ta8 é mate imediato e Ta7 é legal sem mate', () => {
    const mating = applyChessMove(BACK_RANK_FEN, 'a1a8');
    expect(mating.ok && mating.state.status).toBe('checkmate');
    const quiet = applyChessMove(BACK_RANK_FEN, 'a1a7');
    expect(quiet.ok && quiet.state.status).not.toBe('checkmate');
  });
});

describe('createEngineAlternativeMoveValidator: contrato', () => {
  it('devolve Required<AlternativeMoveValidatorPort> e resolve Promise<boolean>', async () => {
    const engine = createFakeEngine(new Map());
    const validator: Required<AlternativeMoveValidatorPort> =
      createEngineAlternativeMoveValidator(engine);
    expect(typeof validator.isEquivalentWinningMove).toBe('function');
    const pending = validator.isEquivalentWinningMove(START_FEN, EXPECTED, [EXPECTED]);
    expect(pending).toBeInstanceOf(Promise);
    expect(typeof (await pending)).toBe('boolean');
  });
});

describe('caminhos rápidos (motor nunca é chamado)', () => {
  it('lance idêntico ao esperado => true', async () => {
    const engine = createFakeEngine(new Map());
    expect(await validatorFor(engine)(START_FEN, 'e2e4', ['e2e4'])).toBe(true);
    expect(engine.calls).toHaveLength(0);
  });

  it('comparação com o esperado ignora maiúsculas/minúsculas', async () => {
    const engine = createFakeEngine(new Map());
    expect(await validatorFor(engine)(START_FEN, 'e2e4', ['E2E4'])).toBe(true);
    expect(await validatorFor(engine)(PROMO_FEN, 'e7e8q', ['E7E8Q'])).toBe(true);
    expect(await validatorFor(engine)(PROMO_FEN, 'e7e8Q', ['e7e8q'])).toBe(true);
    expect(engine.calls).toHaveLength(0);
  });

  it('lance ilegal => false', async () => {
    const engine = createFakeEngine(new Map());
    expect(await validatorFor(engine)(START_FEN, 'e2e5', [EXPECTED])).toBe(false);
    expect(engine.calls).toHaveLength(0);
  });

  it('lance ilegal que consta nos esperados continua false', async () => {
    const engine = createFakeEngine(new Map());
    expect(await validatorFor(engine)(START_FEN, 'e2e5', ['e2e5'])).toBe(false);
    expect(engine.calls).toHaveLength(0);
  });

  it('FEN inválido => false', async () => {
    const engine = createFakeEngine(new Map());
    expect(await validatorFor(engine)('isto não é um fen', 'e2e4', ['e2e4'])).toBe(false);
    expect(await validatorFor(engine)('', 'e2e4', [EXPECTED])).toBe(false);
    expect(engine.calls).toHaveLength(0);
  });

  it('candidato que dá mate imediato, diferente do esperado => true', async () => {
    const engine = createFakeEngine(new Map());
    expect(await validatorFor(engine)(BACK_RANK_FEN, 'a1a8', ['a1a7'])).toBe(true);
    expect(engine.calls).toHaveLength(0);
  });
});

describe('profundidade', () => {
  it('padrão usa depth 14 e multiPv 1 em todas as chamadas', async () => {
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, cp(-300), EXPECTED, cp(-300)));
    await validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED]);
    expect(engine.calls.length).toBeGreaterThanOrEqual(2);
    for (const call of engine.calls) {
      expect(call.options.depth).toBe(14);
      expect(call.options.multiPv).toBe(1);
    }
  });

  it('avalia o FEN depois do lance, do candidato e do esperado', async () => {
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, cp(-300), EXPECTED, cp(-300)));
    await validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED]);
    const evaluated = engine.calls.map((call) => call.fen);
    expect(evaluated).toContain(fenAfter(START_FEN, CANDIDATE));
    expect(evaluated).toContain(fenAfter(START_FEN, EXPECTED));
  });

  it('options.depth 8 é elevado para 14', async () => {
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, cp(-300), EXPECTED, cp(-300)));
    await validatorFor(engine, { depth: 8 })(START_FEN, CANDIDATE, [EXPECTED]);
    expect(engine.calls.length).toBeGreaterThan(0);
    for (const call of engine.calls) {
      expect(call.options.depth).toBe(14);
    }
  });

  it('options.depth 20 é respeitado', async () => {
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, cp(-300), EXPECTED, cp(-300)));
    await validatorFor(engine, { depth: 20 })(START_FEN, CANDIDATE, [EXPECTED]);
    expect(engine.calls.length).toBeGreaterThan(0);
    for (const call of engine.calls) {
      expect(call.options.depth).toBe(20);
    }
  });

  it('options.depth fracionário 14.7 é truncado para 14', async () => {
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, cp(-300), EXPECTED, cp(-300)));
    await validatorFor(engine, { depth: 14.7 })(START_FEN, CANDIDATE, [EXPECTED]);
    expect(engine.calls.length).toBeGreaterThan(0);
    for (const call of engine.calls) {
      expect(call.options.depth).toBe(14);
    }
  });

  it('toda chamada usa depth >= 14', async () => {
    for (const depth of [undefined, 1, 14, 30]) {
      const engine = createFakeEngine(scores(START_FEN, CANDIDATE, cp(-300), EXPECTED, cp(-300)));
      await validatorFor(engine, depth === undefined ? undefined : { depth })(
        START_FEN,
        CANDIDATE,
        [EXPECTED]
      );
      for (const call of engine.calls) {
        expect(call.options.depth).toBeGreaterThanOrEqual(14);
      }
    }
  });
});

describe('tolerância de win% (maxWinPercentDrop)', () => {
  it('aceita quando o candidato está dentro de 2 pontos de win% do esperado', async () => {
    // mover +300 (~75,1%) vs +280 (~73,7%): queda ~1,4.
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, cp(-280), EXPECTED, cp(-300)));
    expect(await validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).toBe(true);
  });

  it('aceita candidato melhor que o esperado', async () => {
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, cp(-500), EXPECTED, cp(-300)));
    expect(await validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).toBe(true);
  });

  it('rejeita quando a queda passa de 2 (esperado +300 vs candidato +100)', async () => {
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, cp(-100), EXPECTED, cp(-300)));
    expect(await validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).toBe(false);
  });

  it('maxWinPercentDrop maior alarga a aceitação', async () => {
    // queda ~16: reprovada no padrão, aprovada com 20.
    const map = scores(START_FEN, CANDIDATE, cp(-100), EXPECTED, cp(-300));
    expect(await validatorFor(createFakeEngine(map))(START_FEN, CANDIDATE, [EXPECTED])).toBe(false);
    expect(
      await validatorFor(createFakeEngine(map), { maxWinPercentDrop: 20 })(START_FEN, CANDIDATE, [
        EXPECTED,
      ])
    ).toBe(true);
  });

  it('maxWinPercentDrop menor estreita a aceitação', async () => {
    // queda ~1,4: aprovada no padrão, reprovada com 1.
    const map = scores(START_FEN, CANDIDATE, cp(-280), EXPECTED, cp(-300));
    expect(await validatorFor(createFakeEngine(map))(START_FEN, CANDIDATE, [EXPECTED])).toBe(true);
    expect(
      await validatorFor(createFakeEngine(map), { maxWinPercentDrop: 1 })(START_FEN, CANDIDATE, [
        EXPECTED,
      ])
    ).toBe(false);
  });

  it('com várias soluções esperadas compara com a melhor delas', async () => {
    const nf3 = 'g1f3';
    const map = new Map<string, EngineScore>([
      [fenAfter(START_FEN, CANDIDATE), cp(-100)],
      [fenAfter(START_FEN, EXPECTED), cp(-100)],
      [fenAfter(START_FEN, nf3), cp(-300)],
    ]);
    // O melhor esperado é Cf3 (+300); o candidato (+100) fica 16 abaixo.
    expect(await validatorFor(createFakeEngine(map))(START_FEN, CANDIDATE, [EXPECTED, nf3])).toBe(
      false
    );
  });

  it('ignora soluções esperadas ilegais quando há ao menos uma legal', async () => {
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, cp(-300), EXPECTED, cp(-300)));
    expect(await validatorFor(engine)(START_FEN, CANDIDATE, ['zzzz', EXPECTED])).toBe(true);
  });
});

describe('inversão de perspectiva (pontuação é do oponente em fenAfter)', () => {
  it('brancas: cp -300 nos dois FENs (oponente perdendo) => aceita', async () => {
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, cp(-300), EXPECTED, cp(-300)));
    expect(await validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).toBe(true);
  });

  it('brancas: candidato deixa o oponente +300 e esperado -300 => rejeita', async () => {
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, cp(300), EXPECTED, cp(-300)));
    expect(await validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).toBe(false);
  });

  it('pretas: cp -300 nos dois FENs (brancas perdendo) => aceita', async () => {
    const engine = createFakeEngine(scores(AFTER_E4_FEN, 'c7c5', cp(-300), 'e7e5', cp(-300)));
    expect(await validatorFor(engine)(AFTER_E4_FEN, 'c7c5', ['e7e5'])).toBe(true);
  });

  it('pretas: candidato deixa as brancas +300 e esperado -300 => rejeita', async () => {
    const engine = createFakeEngine(scores(AFTER_E4_FEN, 'c7c5', cp(300), 'e7e5', cp(-300)));
    expect(await validatorFor(engine)(AFTER_E4_FEN, 'c7c5', ['e7e5'])).toBe(false);
  });

  it('pretas: candidato melhor para as pretas que o esperado => aceita', async () => {
    const engine = createFakeEngine(scores(AFTER_E4_FEN, 'c7c5', cp(-500), 'e7e5', cp(300)));
    expect(await validatorFor(engine)(AFTER_E4_FEN, 'c7c5', ['e7e5'])).toBe(true);
  });

  it('mate -2 em fenAfter (oponente leva mate) vs esperado cp -400 => aceita', async () => {
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, mate(-2), EXPECTED, cp(-400)));
    expect(await validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).toBe(true);
  });

  it('mate +2 em fenAfter (oponente dá mate no mover) vs esperado cp -400 => rejeita', async () => {
    const engine = createFakeEngine(scores(START_FEN, CANDIDATE, mate(2), EXPECTED, cp(-400)));
    expect(await validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).toBe(false);
  });

  it('pretas: mate -2 aceita e mate +2 rejeita', async () => {
    const accepted = createFakeEngine(scores(AFTER_E4_FEN, 'c7c5', mate(-2), 'e7e5', cp(-400)));
    expect(await validatorFor(accepted)(AFTER_E4_FEN, 'c7c5', ['e7e5'])).toBe(true);
    const rejected = createFakeEngine(scores(AFTER_E4_FEN, 'c7c5', mate(2), 'e7e5', cp(-400)));
    expect(await validatorFor(rejected)(AFTER_E4_FEN, 'c7c5', ['e7e5'])).toBe(false);
  });
});

describe('falha graciosa (resolve false, nunca lança)', () => {
  const good = () => scores(START_FEN, CANDIDATE, cp(-300), EXPECTED, cp(-300));

  it('motor que lança de forma síncrona', async () => {
    const engine: EnginePort = {
      dispose: vi.fn(),
      evaluate: () => {
        throw new Error('falha síncrona');
      },
    };
    await expect(validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).resolves.toBe(false);
  });

  it('motor que rejeita a Promise', async () => {
    const engine = createFakeEngine(new Map());
    await expect(validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).resolves.toBe(false);
    expect(engine.calls.length).toBeGreaterThan(0);
  });

  it('motor que devolve lines vazio', async () => {
    const engine = createFakeEngine(good(), (result) => ({ ...result, lines: [] }));
    await expect(validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).resolves.toBe(false);
  });

  it('motor que devolve bestMoveUci null', async () => {
    const engine = createFakeEngine(good(), (result) => ({ ...result, bestMoveUci: null }));
    await expect(validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).resolves.toBe(false);
  });

  it('resposta rasa do motor (depth menor que o pedido) nunca é aceita', async () => {
    const engine = createFakeEngine(good(), (result) => ({ ...result, depth: 5 }));
    await expect(validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).resolves.toBe(false);
  });

  it('lines fora de ordem: usa a linha multipv 1, não a primeira da lista', async () => {
    // Candidato e esperado iguais (cp -300) na multipv 1; a linha multipv 2 (enganosa) vem antes.
    const engine = createFakeEngine(good(), (result) => ({
      ...result,
      lines: [
        { multipv: 2, depth: result.depth, score: cp(500), pvUci: ['a1a2'] },
        ...result.lines,
      ],
    }));
    await expect(validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).resolves.toBe(true);
  });

  it('sem linha multipv 1 (só multipv 2) => false', async () => {
    const engine = createFakeEngine(good(), (result) => ({
      ...result,
      lines: result.lines.map((line) => ({ ...line, multipv: 2 })),
    }));
    await expect(validatorFor(engine)(START_FEN, CANDIDATE, [EXPECTED])).resolves.toBe(false);
  });

  it('todas as soluções esperadas ilegais', async () => {
    const engine = createFakeEngine(good());
    await expect(validatorFor(engine)(START_FEN, CANDIDATE, ['zzzz', 'e2e5'])).resolves.toBe(false);
  });

  it('lista de soluções esperadas vazia', async () => {
    const engine = createFakeEngine(good());
    await expect(validatorFor(engine)(START_FEN, CANDIDATE, [])).resolves.toBe(false);
  });
});

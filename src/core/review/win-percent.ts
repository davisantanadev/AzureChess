import type { EngineScore } from '../../contracts/engine-port';

type Side = 'w' | 'b';

const WIN_PERCENT_COEFFICIENT = 0.00368208;
const CP_CLAMP = 1000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Converte uma pontuação UCI (do ponto de vista de `scorePerspectiveColor`) para o ponto de vista
 * de `moverColor`. Cores diferentes invertem o sinal; nunca muta a entrada nem produz `-0`.
 */
export function normalizeScoreForMover(
  score: EngineScore,
  moverColor: Side,
  scorePerspectiveColor: Side
): EngineScore {
  if (moverColor === scorePerspectiveColor) {
    return { type: score.type, value: score.value };
  }
  return { type: score.type, value: score.value === 0 ? 0 : -score.value };
}

/** Probabilidade de vitória (0..100) do lado da pontuação, pela curva logística do Lichess. */
export function scoreToWinPercent(score: EngineScore): number {
  if (score.type === 'mate') {
    return score.value > 0 ? 100 : 0;
  }
  const clamped = clamp(score.value, -CP_CLAMP, CP_CLAMP);
  return 50 + 50 * (2 / (1 + Math.exp(-WIN_PERCENT_COEFFICIENT * clamped)) - 1);
}

/** Precisão (0..100) de um lance a partir da queda de win% (fórmula do Lichess). */
export function computeMoveAccuracy(deltaWin: number): number {
  if (!(deltaWin > 0)) {
    return 100;
  }
  return clamp(103.1668 * Math.exp(-0.04354 * deltaWin) - 3.1669, 0, 100);
}

/**
 * Precisão do jogador: média de potência (p = 0,5) das precisões dos lances. É igual ao valor
 * quando todos coincidem e penaliza lances ruins mais que a média aritmética.
 */
export function computePlayerAccuracy(moveAccuracies: readonly number[]): number {
  if (moveAccuracies.length === 0) {
    return 0;
  }
  const clamped = moveAccuracies.map((accuracy) => clamp(accuracy, 0, 100));
  const first = clamped[0] as number;
  if (clamped.every((accuracy) => accuracy === first)) {
    return first;
  }
  const meanSqrt = clamped.reduce((sum, accuracy) => sum + Math.sqrt(accuracy), 0) / clamped.length;
  return clamp(meanSqrt * meanSqrt, 0, 100);
}

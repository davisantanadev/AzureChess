import type { EnginePort } from '../../contracts/engine-port';
import type { AlternativeMoveValidatorPort } from '../../contracts/alternative-move-validator-port';
import { applyChessMove } from '../chess/chess-engine-rules';
import type { ApplyMoveSuccess } from '../chess/types';
import { normalizeScoreForMover, scoreToWinPercent } from './win-percent';

const MIN_DEPTH = 14;
const DEFAULT_MAX_WIN_PERCENT_DROP = 2;

export interface EngineAlternativeMoveValidatorOptions {
  depth?: number;
  maxWinPercentDrop?: number;
}

/**
 * Validador de lances alternativos equivalentes (RN02): aceita o lance se ele for um dos esperados,
 * der mate, ou se a avaliação do motor (depth >= 14) ficar até `maxWinPercentDrop` pontos de win%
 * abaixo da melhor solução esperada. Qualquer falha do motor resulta em `false`.
 */
export function createEngineAlternativeMoveValidator(
  enginePort: EnginePort,
  options?: EngineAlternativeMoveValidatorOptions
): Required<AlternativeMoveValidatorPort> {
  const requestedDepth = options?.depth;
  const depth = Math.max(
    MIN_DEPTH,
    typeof requestedDepth === 'number' && Number.isFinite(requestedDepth)
      ? Math.trunc(requestedDepth)
      : MIN_DEPTH
  );
  const requestedDrop = options?.maxWinPercentDrop;
  const maxWinPercentDrop =
    typeof requestedDrop === 'number' && Number.isFinite(requestedDrop)
      ? requestedDrop
      : DEFAULT_MAX_WIN_PERCENT_DROP;

  /** Win% do lance para quem moveu, ou `null` se o motor não der uma resposta utilizável. */
  async function winPercentOfMove(move: ApplyMoveSuccess): Promise<number | null> {
    if (move.state.status === 'checkmate') {
      return 100;
    }
    const analysis = await enginePort.evaluate(move.fen, { depth, multiPv: 1 });
    // `EngineAnalysisResultSchema` não garante ordenação: escolhe explicitamente a linha MultiPV 1.
    const best = analysis.lines.find((line) => line.multipv === 1);
    // Resposta rasa/interrompida nunca é aceita como evidência para RN02.
    if (best === undefined || analysis.bestMoveUci === null || analysis.depth < depth) {
      return null;
    }
    const opponent = move.color === 'w' ? 'b' : 'w';
    return scoreToWinPercent(normalizeScoreForMover(best.score, move.color, opponent));
  }

  async function isEquivalentWinningMove(
    fen: string,
    candidateUci: string,
    expectedSolutionsUci: readonly string[]
  ): Promise<boolean> {
    try {
      const candidate = applyChessMove(fen, candidateUci);
      if (!candidate.ok) {
        return false;
      }

      const candidateKey = candidate.uci.toLowerCase();
      if (expectedSolutionsUci.some((expected) => expected.trim().toLowerCase() === candidateKey)) {
        return true;
      }
      if (candidate.state.status === 'checkmate') {
        return true;
      }

      const expectedMoves: ApplyMoveSuccess[] = [];
      for (const expected of expectedSolutionsUci) {
        const result = applyChessMove(fen, expected);
        if (result.ok) {
          expectedMoves.push(result);
        }
      }
      if (expectedMoves.length === 0) {
        return false;
      }

      const candidateWin = await winPercentOfMove(candidate);
      if (candidateWin === null) {
        return false;
      }

      let bestExpectedWin = -Infinity;
      for (const expected of expectedMoves) {
        const win = await winPercentOfMove(expected);
        if (win === null) {
          return false;
        }
        bestExpectedWin = Math.max(bestExpectedWin, win);
      }

      return candidateWin >= bestExpectedWin - maxWinPercentDrop;
    } catch {
      return false;
    }
  }

  return { isEquivalentWinningMove };
}

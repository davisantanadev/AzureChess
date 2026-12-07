import { Chess } from 'chess.js';
import type { EngineScore, MultiPvLine } from '../../contracts/engine-port';
import type {
  GameReviewReport,
  MoveClassification,
  PlayerReviewSummary,
  RetryPuzzle,
  ReviewedMove,
} from '../../contracts/game-review-schema';
import { applyChessMove } from '../chess/chess-engine-rules';
import { findOpeningBookMove } from './opening-book-lite';
import { computeMoveAccuracy, computePlayerAccuracy, scoreToWinPercent } from './win-percent';

type Side = 'w' | 'b';

export interface ClassifyMoveInput {
  readonly fenBefore: string;
  readonly fenAfter: string;
  readonly playedUci: string;
  readonly playedSan: string;
  readonly mover: Side;
  readonly bestMoveUci: string | null;
  /** Pontuação antes do lance, do ponto de vista de quem jogou. */
  readonly scoreBefore: EngineScore;
  /** Pontuação depois do lance, do ponto de vista de quem jogou. */
  readonly scoreAfter: EngineScore;
  /** Melhores linhas em `fenBefore` (multipv), usadas para detectar "único lance". */
  readonly topLinesBefore?: readonly MultiPvLine[];
}

export interface ClassifyMoveResult {
  readonly classification: MoveClassification;
  readonly winPercentBefore: number;
  readonly winPercentAfter: number;
  readonly deltaWin: number;
  readonly accuracy: number;
  readonly explanationPtBr: string;
  readonly isSacrifice: boolean;
  readonly isOnlyMove: boolean;
}

/** Limiares de queda de win% (pontos percentuais). */
const BEST_MAX_DELTA = 0.5;
const GOOD_MAX_DELTA = 5;
const INACCURACY_MAX_DELTA = 10;
const MISTAKE_MAX_DELTA = 20;
const BOOK_MAX_DELTA = 10;
const GREAT_MAX_DELTA = 2;
const BRILLIANT_MAX_DELTA = 2;
const BRILLIANT_MIN_WIN_AFTER = 65;
const ONLY_MOVE_MIN_GAP = 12;
const SACRIFICE_MIN_NET_LOSS = 2;
const KING_VALUE = 100;

const PIECE_VALUES: Readonly<Record<string, number>> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: KING_VALUE,
};

function pieceValue(piece: string | undefined): number {
  return piece === undefined ? 0 : (PIECE_VALUES[piece] ?? 0);
}

function sameUci(a: string | null, b: string | null): boolean {
  return a !== null && b !== null && a.trim().toLowerCase() === b.trim().toLowerCase();
}

function isMateAgainst(score: EngineScore): boolean {
  return score.type === 'mate' && score.value < 0;
}

/**
 * Sacrifício: peça menor/torre/dama (valor >= 3) que pode ser capturada de imediato e cuja perda
 * líquida é real, ou seja, a casa está sem defesa ou há um atacante de menor valor.
 */
function detectSacrifice(input: ClassifyMoveInput): boolean {
  const played = applyChessMove(input.fenBefore, input.playedUci);
  if (!played.ok) {
    return false;
  }

  let chess: Chess;
  try {
    chess = new Chess(input.fenAfter);
  } catch {
    return false;
  }

  const movedPiece = chess.get(played.to);
  if (!movedPiece || movedPiece.color !== input.mover) {
    return false;
  }
  const movedValue = pieceValue(movedPiece.type);
  if (movedValue < 3 || movedValue === KING_VALUE) {
    return false;
  }

  const netLoss = movedValue - pieceValue(played.captured);
  if (netLoss < SACRIFICE_MIN_NET_LOSS) {
    return false;
  }

  const captures = chess
    .moves({ verbose: true })
    .filter((move) => move.to === played.to && move.captured !== undefined);
  if (captures.length === 0) {
    return false;
  }

  const isDefended = chess.attackers(played.to, input.mover).length > 0;
  const cheapestAttacker = Math.min(...captures.map((move) => pieceValue(move.piece)));
  return !isDefended || cheapestAttacker < movedValue;
}

function detectOnlyMove(topLines: readonly MultiPvLine[] | undefined): boolean {
  if (!topLines) {
    return false;
  }
  const first = topLines.find((line) => line.multipv === 1);
  const second = topLines.find((line) => line.multipv === 2);
  if (!first || !second) {
    return false;
  }
  return scoreToWinPercent(first.score) - scoreToWinPercent(second.score) >= ONLY_MOVE_MIN_GAP;
}

function bestMoveSan(fenBefore: string, bestMoveUci: string | null): string | null {
  if (bestMoveUci === null) {
    return null;
  }
  const result = applyChessMove(fenBefore, bestMoveUci);
  return result.ok ? result.san : null;
}

function buildExplanation(
  classification: MoveClassification,
  input: ClassifyMoveInput,
  context: { mateOverride: boolean; openingName: string | null }
): string {
  const san = input.playedSan;
  const bestSan = bestMoveSan(input.fenBefore, input.bestMoveUci);
  const alternative = bestSan !== null ? ` O melhor lance era ${bestSan}.` : '';

  switch (classification) {
    case 'book':
      return context.openingName !== null
        ? `${san} é um lance de livro: ${context.openingName}. Siga a teoria da abertura.`
        : `${san} é um lance de livro, conhecido da teoria de aberturas.`;
    case 'brilliant':
      return `${san} é brilhante! Você sacrificou material e manteve uma posição muito favorável.`;
    case 'great':
      return `${san} é um ótimo lance: era o único que mantinha a vantagem, e você o encontrou.`;
    case 'best':
      return `${san} é o melhor lance da posição, ou praticamente igual a ele.`;
    case 'good':
      return `${san} é um bom lance, que perde muito pouco da sua vantagem.${alternative}`;
    case 'inaccuracy':
      return `${san} é uma imprecisão: a posição piorou um pouco.${alternative}`;
    case 'mistake':
      return `${san} é um erro: você perdeu uma parte importante da vantagem.${alternative}`;
    case 'blunder':
      return context.mateOverride
        ? `${san} é um erro grave: permite um xeque-mate forçado ao adversário.${alternative}`
        : `${san} é um erro grave que muda o rumo da partida.${alternative}`;
  }
}

/**
 * Classifica um lance. Precedência: livro, brilhante, ótimo, override de mate, melhor, bom,
 * imprecisão, erro e erro grave.
 */
export function classifyMove(input: ClassifyMoveInput): ClassifyMoveResult {
  const winPercentBefore = scoreToWinPercent(input.scoreBefore);
  const winPercentAfter = scoreToWinPercent(input.scoreAfter);
  const deltaWin = Math.max(0, winPercentBefore - winPercentAfter);
  const accuracy = computeMoveAccuracy(deltaWin);

  const isSacrifice = detectSacrifice(input);
  const isOnlyMove = detectOnlyMove(input.topLinesBefore);
  const playedBest = sameUci(input.playedUci, input.bestMoveUci);
  const bookMatch = findOpeningBookMove(input.fenBefore, input.playedUci);
  const mateOverride = isMateAgainst(input.scoreAfter) && !isMateAgainst(input.scoreBefore);

  let classification: MoveClassification;
  if (bookMatch !== null && deltaWin <= BOOK_MAX_DELTA) {
    classification = 'book';
  } else if (
    isSacrifice &&
    deltaWin <= BRILLIANT_MAX_DELTA &&
    winPercentAfter >= BRILLIANT_MIN_WIN_AFTER
  ) {
    classification = 'brilliant';
  } else if (isOnlyMove && deltaWin <= GREAT_MAX_DELTA) {
    classification = 'great';
  } else if (mateOverride) {
    classification = 'blunder';
  } else if (deltaWin <= BEST_MAX_DELTA || (playedBest && deltaWin <= GOOD_MAX_DELTA)) {
    classification = 'best';
  } else if (deltaWin <= GOOD_MAX_DELTA) {
    classification = 'good';
  } else if (deltaWin <= INACCURACY_MAX_DELTA) {
    classification = 'inaccuracy';
  } else if (deltaWin <= MISTAKE_MAX_DELTA) {
    classification = 'mistake';
  } else {
    classification = 'blunder';
  }

  return {
    classification,
    winPercentBefore,
    winPercentAfter,
    deltaWin,
    accuracy,
    explanationPtBr: buildExplanation(classification, input, {
      mateOverride,
      openingName: bookMatch?.openingNamePtBr ?? null,
    }),
    isSacrifice,
    isOnlyMove,
  };
}

/** Lances em que o jogador errou (erro ou erro grave) e havia um lance melhor, em ordem de ply. */
export function extractRetryPuzzles(
  moves: readonly ReviewedMove[],
  playerColor: Side
): RetryPuzzle[] {
  const puzzles: RetryPuzzle[] = [];
  const sorted = [...moves].sort((a, b) => a.ply - b.ply);

  for (const move of sorted) {
    if (move.mover !== playerColor) continue;
    if (move.classification !== 'mistake' && move.classification !== 'blunder') continue;
    if (
      move.bestMoveUci === null ||
      move.bestMoveUci.trim() === '' ||
      sameUci(move.bestMoveUci, move.playedUci)
    ) {
      continue;
    }

    puzzles.push({
      id: `retry-ply-${move.ply}`,
      ply: move.ply,
      mover: move.mover,
      fenBefore: move.fenBefore,
      playedUci: move.playedUci,
      playedSan: move.playedSan,
      bestMoveUci: move.bestMoveUci,
      classification: move.classification,
      explanationPtBr: move.explanationPtBr,
    });
  }

  return puzzles;
}

function summarizeSide(moves: readonly ReviewedMove[], side: Side): PlayerReviewSummary {
  const sideMoves = moves.filter((move) => move.mover === side);
  const counts: PlayerReviewSummary['counts'] = {
    book: 0,
    brilliant: 0,
    great: 0,
    best: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };
  for (const move of sideMoves) {
    counts[move.classification] += 1;
  }
  return {
    accuracy: computePlayerAccuracy(sideMoves.map((move) => move.accuracy)),
    counts,
    moveCount: sideMoves.length,
  };
}

export function buildGameReviewReport(
  moves: readonly ReviewedMove[],
  playerColor: Side
): GameReviewReport {
  return {
    white: summarizeSide(moves, 'w'),
    black: summarizeSide(moves, 'b'),
    moves: [...moves],
    retryPuzzles: extractRetryPuzzles(moves, playerColor),
  };
}

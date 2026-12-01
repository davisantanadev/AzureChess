import { Chess, type Move } from 'chess.js';
import type { ChessSoundEvent } from '../ports/audio-port';
import {
  isPromotionPiece,
  isSquare,
  type ApplyMoveResult,
  type ApplyMoveSuccess,
  type BoardPositionState,
  type ChessMoveInput,
  type GameStatus,
  type LegalDestination,
  type LoadPositionResult,
  type PromotionPiece,
  type Square,
} from './types';

export const DEFAULT_START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const UCI_MOVE_PATTERN = /^([a-h][1-8])([a-h][1-8])([qrbnQRBN])?$/;

function compareSquares(a: Square, b: Square): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function tryCreateChess(fen: string): { ok: true; chess: Chess } | { ok: false; message: string } {
  if (typeof fen !== 'string' || fen.trim().length === 0) {
    return {
      ok: false,
      message: 'FEN inválido: a string FEN não pode estar vazia.',
    };
  }

  try {
    return { ok: true, chess: new Chess(fen.trim()) };
  } catch {
    return {
      ok: false,
      message: 'FEN inválido: a notação fornecida está malformada ou representa posição ilegal.',
    };
  }
}

function resolveGameStatus(chess: Chess, inCheck: boolean, isDraw: boolean): GameStatus {
  if (chess.isCheckmate()) return 'checkmate';
  if (chess.isStalemate()) return 'stalemate';
  if (chess.isThreefoldRepetition()) return 'threefold-repetition';
  if (chess.isDrawByFiftyMoves()) return 'fifty-move-rule';
  if (chess.isInsufficientMaterial()) return 'insufficient-material';
  if (isDraw) return 'draw';
  if (inCheck) return 'check';
  return 'active';
}

function extractBoardState(chess: Chess): BoardPositionState {
  const turn = chess.turn();
  const inCheck = chess.isCheck();
  const isDraw = chess.isDraw();
  const isGameOver = chess.isGameOver();
  const status = resolveGameStatus(chess, inCheck, isDraw);
  const winner = status === 'checkmate' ? (turn === 'w' ? 'b' : 'w') : null;
  const kingInCheckSquare = inCheck
    ? (chess.findPiece({ type: 'k', color: turn })[0] ?? null)
    : null;

  return {
    fen: chess.fen(),
    turn,
    status,
    inCheck,
    isGameOver,
    isDraw,
    winner,
    kingInCheckSquare,
    fullMoveNumber: chess.moveNumber(),
  };
}

function classifyMoveSound(
  state: BoardPositionState,
  played: Move,
  isCapture: boolean,
  isCastling: boolean
): ChessSoundEvent {
  if (state.inCheck || state.status === 'checkmate') {
    return 'check';
  }
  if (played.isPromotion()) {
    return 'promote';
  }
  if (isCastling) {
    return 'castle';
  }
  if (isCapture) {
    return 'capture';
  }
  return 'move';
}

function buildMoveSuccess(chess: Chess, played: Move): ApplyMoveSuccess {
  const state = extractBoardState(chess);
  const promotion =
    played.promotion !== undefined && isPromotionPiece(played.promotion)
      ? played.promotion
      : undefined;
  const isCapture = played.isCapture() || played.isEnPassant();
  const isEnPassant = played.isEnPassant();
  const isCastling = played.isKingsideCastle() || played.isQueensideCastle();

  return {
    ok: true,
    previousFen: played.before,
    fen: state.fen,
    san: played.san,
    uci: `${played.from}${played.to}${promotion ?? ''}`,
    from: played.from,
    to: played.to,
    piece: played.piece,
    color: played.color,
    ...(played.captured !== undefined ? { captured: played.captured } : {}),
    ...(promotion !== undefined ? { promotion } : {}),
    isCapture,
    isEnPassant,
    isCastling,
    sound: classifyMoveSound(state, played, isCapture, isCastling),
    state,
  };
}

function applyCoordinateMove(
  chess: Chess,
  from: Square,
  to: Square,
  promotion?: PromotionPiece
): ApplyMoveResult {
  const legalFrom = chess.moves({ verbose: true, square: from });
  const matchingTargets = legalFrom.filter((candidate) => candidate.to === to);

  if (matchingTargets.length === 0) {
    return {
      ok: false,
      code: 'ILLEGAL_MOVE',
      message: 'Lance ilegal para a posição atual.',
      from,
      to,
    };
  }

  const requiresPromotion = matchingTargets.some((candidate) => candidate.isPromotion());
  if (requiresPromotion && promotion === undefined) {
    return {
      ok: false,
      code: 'REQUIRES_PROMOTION',
      message: 'Escolha a peça de promoção.',
      from,
      to,
    };
  }

  if (!requiresPromotion && promotion !== undefined) {
    return {
      ok: false,
      code: 'ILLEGAL_MOVE',
      message: 'Promoção não permitida para este lance.',
      from,
      to,
    };
  }

  try {
    const played = chess.move(promotion !== undefined ? { from, to, promotion } : { from, to });
    return buildMoveSuccess(chess, played);
  } catch {
    return {
      ok: false,
      code: 'ILLEGAL_MOVE',
      message: 'Lance ilegal para a posição atual.',
      from,
      to,
    };
  }
}

/**
 * Carrega uma posição FEN com segurança, sem lançar exceções para entradas inválidas.
 */
export function loadChessPosition(fen: string): LoadPositionResult {
  const loaded = tryCreateChess(fen);
  if (!loaded.ok) {
    return {
      ok: false,
      code: 'INVALID_FEN',
      message: loaded.message,
    };
  }

  return {
    ok: true,
    state: extractBoardState(loaded.chess),
  };
}

/**
 * Lista destinos legais a partir de uma casa, deduplicando casas de promoção.
 */
export function getLegalMovesFromSquare(fen: string, square: Square): LegalDestination[] {
  if (!isSquare(square)) {
    return [];
  }

  const loaded = tryCreateChess(fen);
  if (!loaded.ok) {
    return [];
  }

  const verboseMoves = loaded.chess.moves({ verbose: true, square });
  const destinationsByTarget = new Map<Square, LegalDestination>();

  for (const candidate of verboseMoves) {
    const destination: LegalDestination = {
      from: candidate.from,
      to: candidate.to,
      san: candidate.san,
      uci: `${candidate.from}${candidate.to}${candidate.promotion ?? ''}`,
      isCapture: candidate.isCapture() || candidate.isEnPassant(),
      isPromotion: candidate.isPromotion(),
    };

    const existing = destinationsByTarget.get(candidate.to);
    if (!existing || (candidate.isPromotion() && candidate.promotion === 'q')) {
      destinationsByTarget.set(candidate.to, destination);
    }
  }

  return Array.from(destinationsByTarget.values());
}

/**
 * Valida e executa um lance FIDE (UCI, SAN ou objeto) com detecção explícita de promoção.
 */
export function applyChessMove(fen: string, move: ChessMoveInput): ApplyMoveResult {
  const loaded = tryCreateChess(fen);
  if (!loaded.ok) {
    return {
      ok: false,
      code: 'INVALID_FEN',
      message: loaded.message,
    };
  }

  const { chess } = loaded;

  if (typeof move === 'string') {
    const trimmed = move.trim();
    if (trimmed.length === 0) {
      return {
        ok: false,
        code: 'ILLEGAL_MOVE',
        message: 'Lance vazio ou inválido.',
      };
    }

    const uciMatch = UCI_MOVE_PATTERN.exec(trimmed);
    if (uciMatch && uciMatch[1] && uciMatch[2] && isSquare(uciMatch[1]) && isSquare(uciMatch[2])) {
      const promoText = uciMatch[3]?.toLowerCase();
      if (promoText !== undefined && !isPromotionPiece(promoText)) {
        return {
          ok: false,
          code: 'ILLEGAL_MOVE',
          message: 'Peça de promoção inválida.',
          from: uciMatch[1],
          to: uciMatch[2],
        };
      }
      return applyCoordinateMove(chess, uciMatch[1], uciMatch[2], promoText);
    }

    try {
      const played = chess.move(trimmed, { strict: true });
      return buildMoveSuccess(chess, played);
    } catch {
      return {
        ok: false,
        code: 'ILLEGAL_MOVE',
        message: 'Lance ilegal para a posição atual.',
      };
    }
  }

  if (!move || typeof move !== 'object' || !isSquare(move.from) || !isSquare(move.to)) {
    return {
      ok: false,
      code: 'ILLEGAL_MOVE',
      message: 'Casa de origem ou destino inválida.',
    };
  }

  if (move.promotion !== undefined && !isPromotionPiece(move.promotion)) {
    return {
      ok: false,
      code: 'ILLEGAL_MOVE',
      message: 'Peça de promoção inválida.',
      from: move.from,
      to: move.to,
    };
  }

  return applyCoordinateMove(chess, move.from, move.to, move.promotion);
}

/**
 * Lista de forma determinística as casas das peças brancas e pretas que atacam/defendem `square`.
 */
export function inspectSquareDefense(
  fen: string,
  square: Square
): { attackersWhite: Square[]; attackersBlack: Square[] } {
  if (!isSquare(square)) {
    return { attackersWhite: [], attackersBlack: [] };
  }

  const loaded = tryCreateChess(fen);
  if (!loaded.ok) {
    return { attackersWhite: [], attackersBlack: [] };
  }

  const attackersWhite = loaded.chess.attackers(square, 'w').sort(compareSquares);
  const attackersBlack = loaded.chess.attackers(square, 'b').sort(compareSquares);

  return { attackersWhite, attackersBlack };
}

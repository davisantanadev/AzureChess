import type { ChessSoundEvent } from '../ports/audio-port';

/**
 * Todas as 64 casas algébricas válidas do tabuleiro de xadrez.
 */
export const ALL_SQUARES = [
  'a8',
  'b8',
  'c8',
  'd8',
  'e8',
  'f8',
  'g8',
  'h8',
  'a7',
  'b7',
  'c7',
  'd7',
  'e7',
  'f7',
  'g7',
  'h7',
  'a6',
  'b6',
  'c6',
  'd6',
  'e6',
  'f6',
  'g6',
  'h6',
  'a5',
  'b5',
  'c5',
  'd5',
  'e5',
  'f5',
  'g5',
  'h5',
  'a4',
  'b4',
  'c4',
  'd4',
  'e4',
  'f4',
  'g4',
  'h4',
  'a3',
  'b3',
  'c3',
  'd3',
  'e3',
  'f3',
  'g3',
  'h3',
  'a2',
  'b2',
  'c2',
  'd2',
  'e2',
  'f2',
  'g2',
  'h2',
  'a1',
  'b1',
  'c1',
  'd1',
  'e1',
  'f1',
  'g1',
  'h1',
] as const;

export type Square = (typeof ALL_SQUARES)[number];

const SQUARE_SET: ReadonlySet<string> = new Set(ALL_SQUARES);

/**
 * Verifica se uma string corresponde a uma casa algébrica válida (`a1`–`h8`).
 */
export function isSquare(value: string): value is Square {
  return SQUARE_SET.has(value);
}

export type PieceColor = 'w' | 'b';

export type BoardOrientation = 'white' | 'black';

export const PROMOTION_PIECES = ['q', 'r', 'b', 'n'] as const;

export type PromotionPiece = (typeof PROMOTION_PIECES)[number];

const PROMOTION_SET: ReadonlySet<string> = new Set(PROMOTION_PIECES);

/**
 * Verifica se uma string corresponde a uma peça válida de promoção (`q`, `r`, `b`, `n`).
 */
export function isPromotionPiece(value: string): value is PromotionPiece {
  return PROMOTION_SET.has(value);
}

export type PieceSymbol = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export type ArrowRole = 'good' | 'threat' | 'plan';

export type BoardArrow = {
  from: Square;
  to: Square;
  role: ArrowRole;
};

export type SquareHighlight = {
  square: Square;
  tone: 'selected' | 'legal' | 'last-move' | 'check' | 'hint';
};

export type GameStatus =
  | 'active'
  | 'check'
  | 'checkmate'
  | 'stalemate'
  | 'threefold-repetition'
  | 'fifty-move-rule'
  | 'insufficient-material'
  | 'draw';

export type BoardPositionState = {
  fen: string;
  turn: PieceColor;
  status: GameStatus;
  inCheck: boolean;
  isGameOver: boolean;
  isDraw: boolean;
  winner: PieceColor | null;
  kingInCheckSquare: Square | null;
  fullMoveNumber: number;
};

export type LegalDestination = {
  from: Square;
  to: Square;
  san: string;
  uci: string;
  isCapture: boolean;
  isPromotion: boolean;
};

export type LoadPositionResult =
  { ok: true; state: BoardPositionState } | { ok: false; code: 'INVALID_FEN'; message: string };

export type ChessMoveInput =
  | {
      from: Square;
      to: Square;
      promotion?: PromotionPiece;
    }
  | string;

export type ApplyMoveSuccess = {
  ok: true;
  previousFen: string;
  fen: string;
  san: string;
  uci: string;
  from: Square;
  to: Square;
  piece: PieceSymbol;
  color: PieceColor;
  captured?: PieceSymbol;
  promotion?: PromotionPiece;
  isCapture: boolean;
  isEnPassant: boolean;
  isCastling: boolean;
  sound: ChessSoundEvent;
  state: BoardPositionState;
};

export type ApplyMoveFailure = {
  ok: false;
  code: 'INVALID_FEN' | 'ILLEGAL_MOVE' | 'REQUIRES_PROMOTION';
  message: string;
  from?: Square;
  to?: Square;
};

export type ApplyMoveResult = ApplyMoveSuccess | ApplyMoveFailure;

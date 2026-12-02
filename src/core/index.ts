export type { AudioSfxPort, ChessSoundEvent } from './ports/audio-port';

export { ALL_SQUARES, PROMOTION_PIECES, isPromotionPiece, isSquare } from './chess/types';
export type {
  ApplyMoveFailure,
  ApplyMoveResult,
  ApplyMoveSuccess,
  ArrowRole,
  BoardArrow,
  BoardOrientation,
  BoardPositionState,
  ChessMoveInput,
  GameStatus,
  LegalDestination,
  LoadPositionResult,
  PieceColor,
  PieceSymbol,
  PromotionPiece,
  Square,
  SquareHighlight,
} from './chess/types';

export {
  DEFAULT_START_FEN,
  applyChessMove,
  getLegalMovesFromSquare,
  inspectSquareDefense,
  loadChessPosition,
} from './chess/chess-engine-rules';

export { validateExerciseIntegrity } from './curriculum/validate-exercise';
export type { ExerciseIntegrityResult } from './curriculum/validate-exercise';

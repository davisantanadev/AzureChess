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

export {
  computeMoveAccuracy,
  computePlayerAccuracy,
  normalizeScoreForMover,
  scoreToWinPercent,
} from './review/win-percent';

export {
  OPENING_BOOK_ENTRIES,
  findOpeningBookMove,
  isOpeningBookMove,
} from './review/opening-book-lite';
export type { OpeningBookEntry, OpeningBookMatch } from './review/opening-book-lite';

export { buildGameReviewReport, classifyMove, extractRetryPuzzles } from './review/classify-move';
export type { ClassifyMoveInput, ClassifyMoveResult } from './review/classify-move';

export { createEngineAlternativeMoveValidator } from './review/alternative-move-evaluator';
export type { EngineAlternativeMoveValidatorOptions } from './review/alternative-move-evaluator';

export { validateExerciseIntegrity } from './curriculum/validate-exercise';
export type { ExerciseIntegrityResult } from './curriculum/validate-exercise';

export {
  continueLesson,
  createLessonSession,
  evaluateMoveAnswer,
  getCurrentCard,
  getLessonProgress,
  getLessonSummary,
  requestHint,
  submitChoice,
  submitMove,
} from './curriculum/lesson-session';
export type {
  LessonCard,
  LessonCardStatus,
  LessonFeedbackSound,
  LessonProgress,
  LessonRetry,
  LessonSessionMode,
  LessonSessionOptions,
  LessonSessionState,
  LessonSummary,
} from './curriculum/lesson-session';

export {
  applyPlacementTestResult,
  completeLesson,
  computeLessonStatuses,
  createEmptyTrailProgress,
} from './curriculum/trail-progress';

export {
  LESSON_BASE_XP,
  LESSON_FIRST_COMPLETION_GEMS,
  LESSON_GOOD_ACCURACY_BONUS_XP,
  LESSON_GOOD_ACCURACY_THRESHOLD,
  LESSON_PERFECT_BONUS_XP,
  LESSON_PRACTICE_XP,
  PLACEMENT_PASSED_GEMS,
  PLACEMENT_PASSED_XP,
  computeLessonReward,
} from './gamification/xp-engine';
export type { LessonReward, LessonRewardInput } from './gamification/xp-engine';

export {
  DEFAULT_HEART_REFILL_COST_GEMS,
  HEART_REFILL_INTERVAL_MS,
  awardPracticeHeart,
  computeRegeneratedHearts,
  consumeHeart,
  refillHeartsByGems,
} from './gamification/hearts-engine';
export type {
  ConsumeHeartResult,
  HeartsState,
  PracticeHeartResult,
  RefillHeartsResult,
  RegenerationResult,
} from './gamification/hearts-engine';

export {
  applyDailyActivity,
  getEffectiveStreak,
  diffLocalDays,
  isValidTimeZone,
  toLocalDateKey,
} from './gamification/streak-engine';
export type {
  DailyActivityResult,
  EffectiveStreak,
  StreakState,
} from './gamification/streak-engine';

export { SHOP_CATALOG, equipBoardTheme, purchaseShopItem } from './gamification/shop-engine';
export type { EquipResult, PurchaseErrorCode, PurchaseResult } from './gamification/shop-engine';

export {
  DEMOTION_SLOTS,
  PROMOTION_SLOTS,
  getIsoWeekBounds,
  getIsoWeekKey,
  msUntilWeekEnd,
  rankCohortMembers,
  resolveWeeklyTierTransition,
} from './gamification/league-engine';
export type { CohortMemberInput } from './gamification/league-engine';

/**
 * Casos de uso de gamificação (portas injetadas). `completeLesson` da trilha (função pura) já ocupa
 * esse nome neste índice; o caso de uso transacional sai como `completeLessonSession`.
 */
export {
  completeLesson as completeLessonSession,
  equip,
  getCurrentLeague,
  getProfileView,
  importLocalTrailSnapshot,
  migrateGuestProgress,
  normalizeIanaTimeZone,
  purchase,
  recordMistake,
  updateTimezone,
} from './gamification/use-cases';
export type {
  CompleteLessonInput,
  EquipOutcome,
  GamificationUseCaseDeps,
  HeartsStatus,
  IdempotentInput,
  MigrateGuestInput,
  MigrationOutcome,
  ProfileView,
  PurchaseOutcome,
  TimezoneUpdateOutcome,
  UseCaseResult,
} from './gamification/use-cases';

export {
  EXERCISE_TYPES,
  ExerciseArrowInputSchema,
  ExerciseSchema,
  ExerciseTypeSchema,
} from './curriculum-schema';
export type { Exercise, ExerciseInput, ExerciseType } from './curriculum-schema';

export {
  EloRangeSchema,
  LessonDefinitionSchema,
  PlacementTestSchema,
  SectionDefinitionSchema,
  TUTOR_IDS,
  TrailProgressSnapshotSchema,
  TutorIdSchema,
  UnitDefinitionSchema,
  validateTrailCatalog,
} from './trail-schema';
export type {
  EloRange,
  LessonDefinition,
  LessonNodeStatus,
  PlacementTest,
  SectionDefinition,
  TrailCatalogValidation,
  TrailProgressSnapshot,
  TutorId,
  UnitDefinition,
} from './trail-schema';
export type { TrailProgressPort } from './trail-progress-port';
export type { AlternativeMoveValidatorPort } from './alternative-move-validator-port';
export type { LessonPlayerData, LessonPlayerTutor } from './lesson-player-data';

export type { ClockPort } from './clock-port';
export {
  BOARD_THEME_IDS,
  BoardThemeIdSchema,
  COHORT_MAX_SIZE,
  DEFAULT_BOARD_THEME,
  DEFAULT_LEAGUE_TIER,
  DEFAULT_STREAK_TIMEZONE,
  GamificationProfileSchema,
  IsoWeekKeySchema,
  LEAGUE_TIERS,
  LeagueCohortViewSchema,
  LeagueStandingEntrySchema,
  LeagueTierSchema,
  LeagueZoneSchema,
  LessonCompletionRewardSchema,
  LocalDateKeySchema,
  MAX_HEARTS,
  MAX_STREAK_FREEZES,
  SHOP_ITEM_IDS,
  ShopItemCategorySchema,
  ShopItemIdSchema,
  ShopItemSchema,
} from './gamification-schema';
export type {
  BoardThemeId,
  GamificationProfile,
  LeagueCohortView,
  LeagueStandingEntry,
  LeagueTier,
  LeagueZone,
  LessonCompletionReward,
  ShopItem,
  ShopItemCategory,
  ShopItemId,
} from './gamification-schema';
export type {
  EconomicEventInput,
  EconomicEventResult,
  EconomicMutation,
  EconomicMutationFailure,
  EconomicMutationSuccess,
  EconomicState,
  GamificationProfileDefaults,
  GamificationRepositoryPort,
  TrailProgressRepositoryPort,
} from './gamification-repository-port';
export type {
  IsoWeekKey,
  LeagueCohortEntry,
  LeagueCohortRecord,
  LeagueRepositoryPort,
} from './league-repository-port';

export { EngineAnalysisResultSchema, EngineScoreSchema, MultiPvLineSchema } from './engine-port';
export type {
  CancellationSignal,
  EngineAnalysisResult,
  EngineEvaluateOptions,
  EnginePort,
  EngineScore,
  MultiPvLine,
} from './engine-port';

export {
  BOT_ASSIST_MODES,
  BOT_MOVE_SOURCES,
  BotAssistModeSchema,
  BotMoveResultSchema,
  BotMoveSourceSchema,
  BotProfileSchema,
  GUILD_BOT_PROFILES,
} from './bot-port';
export type {
  BotAssistMode,
  BotChooseMoveOptions,
  BotMoveResult,
  BotMoveSource,
  BotPort,
  BotProfile,
} from './bot-port';

export {
  ClassificationCountsSchema,
  GameReviewReportSchema,
  MOVE_CLASSIFICATIONS,
  MoveClassificationSchema,
  PlayerReviewSummarySchema,
  RetryPuzzleSchema,
  ReviewedMoveSchema,
} from './game-review-schema';
export type {
  ClassificationCounts,
  GameReviewReport,
  MoveClassification,
  PlayerReviewSummary,
  RetryPuzzle,
  ReviewedMove,
} from './game-review-schema';

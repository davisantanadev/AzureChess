import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import {
  BOARD_THEME_IDS,
  LEAGUE_TIERS,
  MAX_HEARTS,
  MAX_STREAK_FREEZES,
  SHOP_ITEM_IDS,
} from '@/contracts/gamification-schema';

/**
 * Schema PostgreSQL 16 de gamificação, trilha e ligas (PR 3.2).
 *
 * `user_id` é `text` SEM chave estrangeira: as tabelas do Better Auth só chegam no PR 3.3
 * (geradas pela CLI do better-auth), que adicionará as FKs `user_id -> user.id ON DELETE CASCADE`
 * em uma migração nova (expand/contract). Até lá a integridade do dono é responsabilidade do handler.
 *
 * Tempo:
 * - `hearts_updated_at_ms` é `bigint` (modo `number`): guarda exatamente o `heartsUpdatedAtMs` do
 *   perfil (epoch ms, ~1,7e12 < 2^53, sem perda). Evita conversões timestamptz<->ms no domínio.
 * - Demais instantes (`*_at`) são `timestamptz`.
 * - `streak_last_activity_date` é `date` (modo string `YYYY-MM-DD`, data civil no fuso do usuário).
 *
 * Domínios finitos (tier, tema, item) usam `text` + CHECK em vez de `pgEnum`, para que incluir um
 * valor novo seja um `ALTER TABLE ... DROP/ADD CONSTRAINT` simples, sem `ALTER TYPE`.
 */

/** Valores vêm de constantes do código (nunca de entrada do usuário). */
const inList = (column: string, values: readonly string[]) =>
  sql.raw(`"${column}" in (${values.map((v) => `'${v}'`).join(', ')})`);

const createdAt = () =>
  timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull();

export const userGamificationProfiles = pgTable(
  'user_gamification_profiles',
  {
    userId: text('user_id').primaryKey(),
    xpTotal: integer('xp_total').notNull().default(0),
    gems: integer('gems').notNull().default(0),
    hearts: integer('hearts').notNull().default(MAX_HEARTS),
    heartsUpdatedAtMs: bigint('hearts_updated_at_ms', { mode: 'number' }).notNull(),
    isPremium: boolean('is_premium').notNull().default(false),
    streakCount: integer('streak_count').notNull().default(0),
    streakLastActivityDate: date('streak_last_activity_date', { mode: 'string' }),
    streakTimezone: text('streak_timezone').notNull().default('America/Sao_Paulo'),
    streakFreezes: integer('streak_freezes').notNull().default(0),
    equippedBoardTheme: text('equipped_board_theme').notNull().default('azure_slate'),
    leagueTier: text('league_tier').notNull().default('peao'),
    leagueWeekKey: text('league_week_key'),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  },
  (t) => [
    check('ugp_xp_total_nonneg', sql`${t.xpTotal} >= 0`),
    check('ugp_gems_nonneg', sql`${t.gems} >= 0`),
    check('ugp_hearts_range', sql`${t.hearts} between 0 and ${sql.raw(String(MAX_HEARTS))}`),
    check('ugp_hearts_updated_nonneg', sql`${t.heartsUpdatedAtMs} >= 0`),
    check('ugp_streak_count_nonneg', sql`${t.streakCount} >= 0`),
    check(
      'ugp_streak_freezes_range',
      sql`${t.streakFreezes} between 0 and ${sql.raw(String(MAX_STREAK_FREEZES))}`
    ),
    check('ugp_streak_timezone_nonblank', sql`length(btrim(${t.streakTimezone})) > 0`),
    check('ugp_board_theme_valid', inList('equipped_board_theme', BOARD_THEME_IDS)),
    check('ugp_league_tier_valid', inList('league_tier', LEAGUE_TIERS)),
    check(
      'ugp_league_week_key_format',
      sql`${t.leagueWeekKey} is null or ${t.leagueWeekKey} ~ '^[0-9]{4}-W[0-9]{2}$'`
    ),
  ]
);

/**
 * Uma linha por lição "tocada". `completed_at` nulo = só há precisão registrada (não concluída);
 * `best_accuracy` nulo = concluída sem precisão registrada. Ao menos um dos dois é obrigatório.
 */
export const userTrailProgress = pgTable(
  'user_trail_progress',
  {
    userId: text('user_id').notNull(),
    lessonId: text('lesson_id').notNull(),
    bestAccuracy: integer('best_accuracy'),
    completedAt: timestamp('completed_at', { withTimezone: true, mode: 'date' }),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.lessonId] }),
    check(
      'utp_best_accuracy_range',
      sql`${t.bestAccuracy} is null or ${t.bestAccuracy} between 0 and 100`
    ),
    check('utp_has_signal', sql`${t.bestAccuracy} is not null or ${t.completedAt} is not null`),
  ]
);

export const userSkippedUnits = pgTable(
  'user_skipped_units',
  {
    userId: text('user_id').notNull(),
    unitId: text('unit_id').notNull(),
    skippedAt: timestamp('skipped_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.unitId] })]
);

/** Dica de UI do snapshot (`lastPlayedLessonId`): uma linha por usuário. */
export const userTrailState = pgTable('user_trail_state', {
  userId: text('user_id').primaryKey(),
  lastPlayedLessonId: text('last_played_lesson_id'),
});

export const userInventoryItems = pgTable(
  'user_inventory_items',
  {
    userId: text('user_id').notNull(),
    itemId: text('item_id').notNull(),
    acquiredAt: timestamp('acquired_at', { withTimezone: true, mode: 'date' })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.itemId] }),
    check('uii_item_valid', inList('item_id', SHOP_ITEM_IDS)),
  ]
);

/**
 * Ledger idempotente. PK COMPOSTA `(user_id, idempotency_key)`: a mesma chave de usuários
 * diferentes não colide nem vaza `result_json` entre contas.
 */
export const gamificationEvents = pgTable(
  'gamification_events',
  {
    userId: text('user_id').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    eventType: text('event_type').notNull(),
    payloadHash: text('payload_hash').notNull(),
    resultJson: jsonb('result_json'),
    xpDelta: integer('xp_delta').notNull().default(0),
    gemsDelta: integer('gems_delta').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.idempotencyKey] }),
    check('ge_key_nonblank', sql`length(${t.idempotencyKey}) > 0`),
  ]
);

export const leagueCohorts = pgTable(
  'league_cohorts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    weekKey: text('week_key').notNull(),
    tier: text('tier').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('league_cohorts_week_tier_idx').on(t.weekKey, t.tier),
    // Alvo da FK composta de league_memberships (garante week_key coerente com a coorte).
    unique('league_cohorts_id_week_uq').on(t.id, t.weekKey),
    check('lc_tier_valid', inList('tier', LEAGUE_TIERS)),
    check('lc_week_key_format', sql`${t.weekKey} ~ '^[0-9]{4}-W[0-9]{2}$'`),
  ]
);

/**
 * `week_key` é denormalizada de `league_cohorts` (FK composta garante a coerência) para que
 * `UNIQUE (user_id, week_key)` imponha "um usuário em uma única coorte por semana" no banco.
 */
export const leagueMemberships = pgTable(
  'league_memberships',
  {
    cohortId: uuid('cohort_id').notNull(),
    userId: text('user_id').notNull(),
    weekKey: text('week_key').notNull(),
    weeklyXp: integer('weekly_xp').notNull().default(0),
    joinedAt: timestamp('joined_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.cohortId, t.userId] }),
    foreignKey({
      name: 'league_memberships_cohort_week_fk',
      columns: [t.cohortId, t.weekKey],
      foreignColumns: [leagueCohorts.id, leagueCohorts.weekKey],
    }).onDelete('cascade'),
    unique('league_memberships_user_week_uq').on(t.userId, t.weekKey),
    index('league_memberships_cohort_xp_idx').on(t.cohortId, sql`${t.weeklyXp} desc`),
    check('lm_weekly_xp_nonneg', sql`${t.weeklyXp} >= 0`),
  ]
);

/** Idempotência do `addWeeklyXp`, escopo `(user_id, idempotency_key)`. */
export const leagueXpEvents = pgTable(
  'league_xp_events',
  {
    userId: text('user_id').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    cohortId: uuid('cohort_id').notNull(),
    delta: integer('delta').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.idempotencyKey] }),
    check('lxe_delta_nonneg', sql`${t.delta} >= 0`),
  ]
);

import { z } from 'zod';

/** Fuso IANA usado quando o do usuário é inválido ou ausente. */
export const DEFAULT_STREAK_TIMEZONE = 'America/Sao_Paulo';

export const MAX_HEARTS = 5;
export const MAX_STREAK_FREEZES = 2;
export const COHORT_MAX_SIZE = 30;

export const LEAGUE_TIERS = ['peao', 'cavalo', 'bispo', 'torre', 'dama', 'grande_mestre'] as const;
export const LeagueTierSchema = z.enum(LEAGUE_TIERS, {
  message: `tier deve ser um de: ${LEAGUE_TIERS.join(', ')}.`,
});
export type LeagueTier = z.infer<typeof LeagueTierSchema>;

export const SHOP_ITEM_IDS = [
  'streak_freeze',
  'heart_refill',
  'board_theme_emerald',
  'board_theme_classic_wood',
  'board_theme_royal_night',
] as const;
export const ShopItemIdSchema = z.enum(SHOP_ITEM_IDS, {
  message: `item da loja inválido.`,
});
export type ShopItemId = z.infer<typeof ShopItemIdSchema>;

/** `azure_slate` é o tema padrão gratuito; os demais são itens da loja (compra única). */
export const BOARD_THEME_IDS = [
  'azure_slate',
  'board_theme_emerald',
  'board_theme_classic_wood',
  'board_theme_royal_night',
] as const;
export const BoardThemeIdSchema = z.enum(BOARD_THEME_IDS, {
  message: 'tema de tabuleiro inválido.',
});
export type BoardThemeId = z.infer<typeof BoardThemeIdSchema>;
export const DEFAULT_BOARD_THEME: BoardThemeId = 'azure_slate';

/** Divisão inicial de todo perfil novo. */
export const DEFAULT_LEAGUE_TIER: LeagueTier = 'peao';

/** Chave de semana ISO `YYYY-Www` (ex.: `2026-W49`). */
export const IsoWeekKeySchema = z
  .string()
  .regex(/^\d{4}-W\d{2}$/, 'semana deve estar no formato YYYY-Www (ex.: 2026-W49).');

const nonNegativeInt = (field: string) =>
  z
    .number({ message: `${field} deve ser um número inteiro.` })
    .int(`${field} deve ser um número inteiro.`)
    .min(0, `${field} não pode ser negativo.`);

/** `true` se `YYYY-MM-DD` existe no calendário (rejeita 2026-13-45 e 2026-02-30). Determinístico. */
function isRealCalendarDate(value: string): boolean {
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  // `Date.UTC` mapeia anos 0-99 para 1900-1999: o ano é normalizado com setUTCFullYear.
  date.setUTCFullYear(year);
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** Data civil local `YYYY-MM-DD` (no fuso IANA do usuário); deve existir no calendário. */
export const LocalDateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'data deve estar no formato YYYY-MM-DD.')
  .refine(isRealCalendarDate, 'data inexistente no calendário.');

export const GamificationProfileSchema = z.object({
  xpTotal: nonNegativeInt('xpTotal'),
  gems: nonNegativeInt('gems'),
  hearts: nonNegativeInt('hearts').max(MAX_HEARTS, `hearts não pode passar de ${MAX_HEARTS}.`),
  /** Instante (ms) a partir do qual corre a recarga do próximo coração. */
  heartsUpdatedAtMs: nonNegativeInt('heartsUpdatedAtMs'),
  isPremium: z.boolean(),
  streakCount: nonNegativeInt('streakCount'),
  streakLastActivityDate: LocalDateKeySchema.nullable(),
  streakTimezone: z.string().trim().min(1, 'streakTimezone é obrigatório.'),
  streakFreezes: nonNegativeInt('streakFreezes').max(
    MAX_STREAK_FREEZES,
    `streakFreezes não pode passar de ${MAX_STREAK_FREEZES}.`
  ),
  equippedBoardTheme: BoardThemeIdSchema,
  /** Divisão atual da liga. Perfil novo começa em `DEFAULT_LEAGUE_TIER` (`'peao'`). */
  leagueTier: LeagueTierSchema,
  /** Última semana ISO em que o tier foi resolvido (promoção/rebaixamento); `null` se nunca. */
  leagueWeekKey: IsoWeekKeySchema.nullable(),
});
export type GamificationProfile = z.infer<typeof GamificationProfileSchema>;

export const ShopItemCategorySchema = z.enum(['energy', 'board_theme']);
export type ShopItemCategory = z.infer<typeof ShopItemCategorySchema>;

export const ShopItemSchema = z.object({
  id: ShopItemIdSchema,
  category: ShopItemCategorySchema,
  name: z.string().trim().min(1),
  description: z.string().trim().min(1),
  priceGems: z.number().int().positive('priceGems deve ser positivo.'),
  /** Consumível (freeze, recarga) ou compra única (tema). */
  consumable: z.boolean(),
  /** Estoque máximo para consumíveis com teto (ex.: `streak_freeze` = 2); `null` sem teto. */
  maxStock: z.number().int().positive().nullable(),
});
export type ShopItem = z.infer<typeof ShopItemSchema>;

export const LeagueZoneSchema = z.enum(['promotion', 'safe', 'demotion']);
export type LeagueZone = z.infer<typeof LeagueZoneSchema>;

export const LeagueStandingEntrySchema = z.object({
  userId: z.string().trim().min(1),
  displayName: z.string().trim().min(1),
  weeklyXp: nonNegativeInt('weeklyXp'),
  updatedAtMs: nonNegativeInt('updatedAtMs'),
  rank: z.number().int().min(1),
  zone: LeagueZoneSchema,
  isCurrentUser: z.boolean(),
});
export type LeagueStandingEntry = z.infer<typeof LeagueStandingEntrySchema>;

export const LeagueCohortViewSchema = z.object({
  cohortId: z.string().trim().min(1),
  weekKey: IsoWeekKeySchema,
  tier: LeagueTierSchema,
  /** Fim da semana ISO (segunda-feira 00:00 UTC seguinte), em ms. */
  endsAtMs: nonNegativeInt('endsAtMs'),
  standings: z
    .array(LeagueStandingEntrySchema)
    .max(COHORT_MAX_SIZE, `uma coorte tem no máximo ${COHORT_MAX_SIZE} jogadores.`),
});
export type LeagueCohortView = z.infer<typeof LeagueCohortViewSchema>;

export const LessonCompletionRewardSchema = z.object({
  xpAwarded: nonNegativeInt('xpAwarded'),
  gemsAwarded: nonNegativeInt('gemsAwarded'),
  /** Corações concedidos por sessão de PRÁTICA com XP (RN04): 0 ou 1. */
  heartsAwarded: nonNegativeInt('heartsAwarded').max(1, 'heartsAwarded não pode passar de 1.'),
  streak: z.object({
    count: nonNegativeInt('streak.count'),
    extended: z.boolean(),
    freezeConsumed: z.boolean(),
    broken: z.boolean(),
  }),
  league: z
    .object({
      weekKey: IsoWeekKeySchema,
      tier: LeagueTierSchema,
      rank: z.number().int().min(1),
      zone: LeagueZoneSchema,
    })
    .optional(),
});
export type LessonCompletionReward = z.infer<typeof LessonCompletionRewardSchema>;

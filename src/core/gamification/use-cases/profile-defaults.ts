import {
  DEFAULT_BOARD_THEME,
  DEFAULT_LEAGUE_TIER,
  DEFAULT_STREAK_TIMEZONE,
  MAX_HEARTS,
  type GamificationProfile,
} from '@/contracts/gamification-schema';
import type { GamificationUseCaseDeps } from './types';

/** Perfil inicial de um usuário novo (corações cheios, sem XP, liga `peao`). */
export function createDefaultProfile(nowMs: number): GamificationProfile {
  return {
    xpTotal: 0,
    gems: 0,
    hearts: MAX_HEARTS,
    heartsUpdatedAtMs: nowMs,
    isPremium: false,
    streakCount: 0,
    streakLastActivityDate: null,
    streakTimezone: DEFAULT_STREAK_TIMEZONE,
    streakFreezes: 0,
    equippedBoardTheme: DEFAULT_BOARD_THEME,
    leagueTier: DEFAULT_LEAGUE_TIER,
    leagueWeekKey: null,
  };
}

/** Garante que o perfil existe (idempotente) antes de qualquer `applyEconomicEvent`. */
export async function ensureProfile(
  deps: GamificationUseCaseDeps,
  userId: string,
  nowMs: number
): Promise<GamificationProfile> {
  return deps.gamification.createProfileIfMissing(userId, createDefaultProfile(nowMs));
}

import {
  MAX_HEARTS,
  MAX_STREAK_FREEZES,
  type BoardThemeId,
  type LeagueTier,
  type ShopItemId,
} from '@/contracts/gamification-schema';
import { computeRegeneratedHearts } from '../hearts-engine';
import { getEffectiveStreak } from '../streak-engine';
import { createDefaultProfile } from './profile-defaults';
import type { GamificationUseCaseDeps } from './types';

export interface ProfileView {
  xpTotal: number;
  gems: number;
  hearts: number;
  maxHearts: number;
  nextRefillInMs: number | null;
  isPremium: boolean;
  streak: {
    count: number;
    atRisk: boolean;
    wouldUseFreeze: boolean;
    freezes: number;
    maxFreezes: number;
    timezone: string;
  };
  equippedBoardTheme: BoardThemeId;
  ownedItemIds: ShopItemId[];
  leagueTier: LeagueTier;
}

/** Leitura do perfil com corações regenerados e ofensiva efetiva; NUNCA grava no banco. */
export async function getProfileView(
  deps: GamificationUseCaseDeps,
  input: { userId: string }
): Promise<ProfileView> {
  const nowMs = deps.clock.nowMs();
  const stored = await deps.gamification.getProfile(input.userId);
  const profile = stored ?? createDefaultProfile(nowMs);
  const owned = stored ? await deps.gamification.listOwnedItems(input.userId) : [];
  const regen = computeRegeneratedHearts(profile, nowMs);
  const streak = getEffectiveStreak(profile, nowMs);
  return {
    xpTotal: profile.xpTotal,
    gems: profile.gems,
    hearts: regen.state.hearts,
    maxHearts: MAX_HEARTS,
    nextRefillInMs: regen.nextRefillInMs,
    isPremium: profile.isPremium,
    streak: {
      count: streak.count,
      atRisk: streak.atRisk,
      wouldUseFreeze: streak.wouldUseFreeze,
      freezes: profile.streakFreezes,
      maxFreezes: MAX_STREAK_FREEZES,
      timezone: profile.streakTimezone,
    },
    equippedBoardTheme: profile.equippedBoardTheme,
    ownedItemIds: owned,
    leagueTier: profile.leagueTier,
  };
}

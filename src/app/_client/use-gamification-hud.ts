'use client';

import { useQuery } from '@tanstack/react-query';
import { gamificationApi } from '@/app/_client/gamification-api';
import { queryKeys } from '@/app/_client/query-keys';
import { useSessionInfo } from '@/app/_client/use-session-info';
import type { ProfileResponse } from '@/adapters/http/gamification-http-client';
import type { GamificationHudData } from '@/shared/design-system/gamification-hud-types';

const MEMBER_FALLBACK_NAME = 'Jogador';

/** Mapeia perfil + sessão para os dados do HUD (puro, testável). */
export function toHudData(
  profile: ProfileResponse,
  session: { isAnonymous: boolean; name: string | null }
): GamificationHudData {
  return {
    status: 'ready',
    streak: {
      count: profile.streak.count,
      atRisk: profile.streak.atRisk,
      freezes: profile.streak.freezes,
      maxFreezes: profile.streak.maxFreezes,
    },
    hearts: {
      current: profile.hearts,
      max: profile.maxHearts,
      isPremium: profile.isPremium,
      nextRefillInMs: profile.nextRefillInMs,
    },
    gems: profile.gems,
    account: session.isAnonymous
      ? { kind: 'guest' }
      : { kind: 'member', name: session.name ?? MEMBER_FALLBACK_NAME },
  };
}

/** Dados do HUD: `useSessionInfo()` + `useQuery(perfil)` (só após existir sessão). */
export function useGamificationHudData(): GamificationHudData {
  const session = useSessionInfo();
  const hasSession = session.data?.hasSession === true;
  const profile = useQuery({
    queryKey: queryKeys.profile,
    queryFn: gamificationApi.fetchProfile,
    enabled: hasSession,
  });

  if (session.isError || profile.isError) return { status: 'unavailable' };
  if (session.data && !session.data.hasSession) {
    return session.data.settled ? { status: 'unavailable' } : { status: 'loading' };
  }
  if (!session.data || !profile.data) return { status: 'loading' };
  return toHudData(profile.data, session.data as { isAnonymous: boolean; name: string | null });
}

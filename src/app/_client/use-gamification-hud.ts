'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authClient } from '@/adapters/auth/auth-client';
import { gamificationApi } from '@/app/_client/gamification-api';
import { readSessionInfo } from '@/app/_client/guest-session';
import { queryKeys } from '@/app/_client/query-keys';
import {
  canRetryGuestBootstrap,
  isGuestBootstrapRunning,
  runGuestBootstrap,
} from '@/app/guest-session-bootstrap';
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

/** Dados do HUD: `useQuery(sessão)` + `useQuery(perfil)` (só após existir sessão). */
export function useGamificationHudData(): GamificationHudData {
  const queryClient = useQueryClient();
  const session = useQuery({
    queryKey: queryKeys.session,
    queryFn: async () => {
      const info = await readSessionInfo(authClient);
      // Sem sessão e sem bootstrap em andamento (ex.: HUD fora do layout de /aprender): dispara
      // o bootstrap, que tem teto de tentativas. Não bloqueia a query.
      if (info.hasSession) return info;
      if (canRetryGuestBootstrap()) void runGuestBootstrap(queryClient);
      // Nada em andamento e nada a tentar (teto esgotado/concluído sem sessão): não espera mais.
      return isGuestBootstrapRunning() || canRetryGuestBootstrap()
        ? info
        : { ...info, settled: true };
    },
  });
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

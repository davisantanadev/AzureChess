'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { gamificationApi } from '@/app/_client/gamification-api';
import { GamificationHudSlot } from '@/app/_client/gamification-hud-slot';
import { queryKeys } from '@/app/_client/query-keys';
import { canRetryGuestBootstrap, runGuestBootstrap } from '@/app/guest-session-bootstrap';
import { useSessionInfo } from '@/app/_client/use-session-info';
import { LeaguesView } from '@/features/leagues/leagues-view';

const CLOCK_INTERVAL_MS = 60_000;

/** Relógio do cliente (atualiza por minuto). A feature só recebe `nowMs` por prop. */
function useNowMs(): number {
  const [nowMs, setNowMs] = React.useState(() => Date.now());
  React.useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), CLOCK_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);
  return nowMs;
}

/**
 * Composition Root de `/ligas`. `GET /api/leagues/current` aloca o usuário numa coorte, então só
 * roda depois de existir sessão (mesma chave de sessão do HUD; o bootstrap do layout a invalida).
 */
export function LeaguesRoot(): React.JSX.Element {
  const nowMs = useNowMs();
  const queryClient = useQueryClient();
  const session = useSessionInfo();
  const hasSession = session.data?.hasSession === true;
  const league = useQuery({
    queryKey: queryKeys.league,
    queryFn: gamificationApi.fetchCurrentLeague,
    enabled: hasSession,
  });
  const noSession = session.data?.hasSession === false && session.data.settled === true;

  let body: React.JSX.Element;
  if (league.data) {
    body = <LeaguesView status="ready" nowMs={nowMs} view={league.data} />;
  } else if (league.isError || session.isError || noSession) {
    body = (
      <LeaguesView
        status="error"
        nowMs={nowMs}
        onRetry={() => {
          if (canRetryGuestBootstrap()) void runGuestBootstrap(queryClient);
          void session.refetch();
          if (hasSession) void league.refetch();
        }}
      />
    );
  } else {
    body = <LeaguesView status="loading" nowMs={nowMs} />;
  }
  return (
    <>
      <GamificationHudSlot className="mb-4" />
      {body}
    </>
  );
}

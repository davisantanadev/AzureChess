'use client';

import { useQuery } from '@tanstack/react-query';
import { authClient } from '@/adapters/auth/auth-client';
import { readSessionInfo, type SessionInfo } from '@/app/_client/guest-session';
import { queryKeys } from '@/app/_client/query-keys';
import { hasGuestBootstrapFinished } from '@/app/guest-session-bootstrap';

/**
 * ÚNICA queryFn da chave `['session']` (HUD, tema, loja, ligas e conta compartilham o cache).
 * SÓ LÊ a sessão: nunca cria convidado. A criação (bootstrap, retries, locks e o `settled` ao
 * desistir) é exclusiva do `GuestSessionBootstrap` dos layouts de /aprender, /loja, /ligas e
 * /conta, que atualiza este cache. Páginas sem o bootstrap (/, /design-system) e crawlers não
 * geram usuários. `settled: true` aqui quando o bootstrap já terminou (sucesso ou falha) sem sessão; assim uma
 * leitura que termina depois da desistência não sobrescreve o `settled` marcado pelo bootstrap.
 */
export async function readSessionQuery(): Promise<SessionInfo> {
  const info = await readSessionInfo(authClient);
  if (info.hasSession) return info;
  return hasGuestBootstrapFinished() ? { ...info, settled: true } : info;
}

const identity = (info: SessionInfo): SessionInfo => info;

/**
 * Sessão atual (convidado ou conta). Variantes por `select`, sempre sobre a MESMA chave/queryFn:
 * `useSessionInfo((i) => i.hasSession)`. Nunca crie outra `useQuery` com `queryKeys.session`
 * (sem queryFn o TanStack Query registra "No queryFn was passed" e o `settled` se perde).
 */
export function useSessionInfo<T = SessionInfo>(select?: (info: SessionInfo) => T) {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: readSessionQuery,
    select: (select ?? identity) as (info: SessionInfo) => T,
  });
}

'use client';

import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { authClient } from '@/adapters/auth/auth-client';
import { gamificationApi } from '@/app/_client/gamification-api';
import { ensureGuestSession } from '@/app/_client/guest-session';
import { queryKeys } from '@/app/_client/query-keys';
import { syncTrailProgressOnce } from '@/app/_client/progress-sync';
import { getTrailProgressPort } from '@/app/_client/trail-progress';

/** Tentativas totais (1 inicial + reentradas por `online`/foco/query). Teto: nunca vira loop. */
export const MAX_BOOTSTRAP_ATTEMPTS = 4;
const LOCK_NAME = 'azurechess-guest-bootstrap';

let started: Promise<void> | null = null;
let failedAttempts = 0;
let completed = false;

/** Há um bootstrap em andamento nesta aba. */
export function isGuestBootstrapRunning(): boolean {
  return started !== null;
}

/**
 * O bootstrap já terminou (com sucesso ou falha) nesta aba e não há execução em andamento: sem
 * sessão, a UI não deve mais esperar (mostra "indisponível"/erro com "Tentar de novo"). Falso em
 * rotas sem `GuestSessionBootstrap` (nunca rodou), onde nada é criado nem se espera.
 */
export function hasGuestBootstrapFinished(): boolean {
  return started === null && (completed || failedAttempts > 0);
}

/** O bootstrap ainda pode ser (re)tentado: não concluiu e não esgotou o teto de tentativas. */
export function canRetryGuestBootstrap(): boolean {
  return !completed && started === null && failedAttempts < MAX_BOOTSTRAP_ATTEMPTS;
}

interface LockManagerLike {
  request<T>(name: string, callback: () => Promise<T>): Promise<T>;
}

/**
 * Exclusão mútua entre abas (Web Locks): a 2ª aba só lê a sessão depois que a 1ª terminou de
 * criá-la, então enxerga o cookie e não cria outro convidado. Sem `navigator.locks` (navegador
 * antigo/SSR) roda direto: sobra a janela de corrida de duas abas novas abertas no mesmo instante.
 */
async function withCrossTabLock<T>(fn: () => Promise<T>): Promise<T> {
  const locks =
    typeof navigator === 'undefined' ? undefined : (navigator as { locks?: LockManagerLike }).locks;
  if (!locks) return fn();
  return locks.request(LOCK_NAME, fn);
}

type BootstrapAuth = Parameters<typeof ensureGuestSession>[0];

/**
 * Sessão (existente/anônima) -> sync da trilha -> invalida as queries. Uma execução por vez por
 * aba; reentrada só após falha e até `MAX_BOOTSTRAP_ATTEMPTS`.
 */
export function runGuestBootstrap(
  queryClient: QueryClient,
  auth: BootstrapAuth = authClient
): Promise<void> {
  if (started) return started;
  if (completed || failedAttempts >= MAX_BOOTSTRAP_ATTEMPTS) return Promise.resolve();
  const run = (async () => {
    const session = await withCrossTabLock(() => ensureGuestSession(auth)).catch(
      () => 'failed' as const
    );
    if (session === 'failed') {
      // Sem sessão (offline/429 esgotado): as telas funcionam só com o localStorage.
      failedAttempts += 1;
      started = null;
      queryClient.setQueryData(queryKeys.session, { hasSession: false, settled: true });
      return;
    }
    completed = true;
    await syncTrailProgressOnce({ port: getTrailProgressPort(), api: gamificationApi });
    await queryClient.invalidateQueries();
  })();
  started = run;
  return run;
}

/** Apenas para testes. */
export function resetGuestBootstrapForTests(): void {
  started = null;
  failedAttempts = 0;
  completed = false;
}

/**
 * Componente sem UI montado no layout de `/aprender`: garante a sessão de convidado sem fricção
 * (RN Guest-First) e sincroniza a trilha local. Após falha (offline) tenta de novo quando a rede
 * volta (`online`) ou a aba reaparece (`visibilitychange`/`focus`), com teto.
 */
export function GuestSessionBootstrap(): null {
  const queryClient = useQueryClient();
  React.useEffect(() => {
    void runGuestBootstrap(queryClient);
    const retry = (): void => {
      if (document.visibilityState === 'hidden') return;
      if (canRetryGuestBootstrap()) void runGuestBootstrap(queryClient);
    };
    window.addEventListener('online', retry);
    window.addEventListener('focus', retry);
    document.addEventListener('visibilitychange', retry);
    return () => {
      window.removeEventListener('online', retry);
      window.removeEventListener('focus', retry);
      document.removeEventListener('visibilitychange', retry);
    };
  }, [queryClient]);
  return null;
}

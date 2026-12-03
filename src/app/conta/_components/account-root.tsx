'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { authClient } from '@/adapters/auth/auth-client';
import { createAttemptKeys } from '@/app/_client/attempt-keys';
import { clearBoardThemeCache } from '@/app/_client/board-theme-sync';
import { gamificationApi } from '@/app/_client/gamification-api';
import { syncTrailProgress } from '@/app/_client/progress-sync';
import { queryKeys } from '@/app/_client/query-keys';
import { getTrailProgressPort } from '@/app/_client/trail-progress';
import { useSessionInfo } from '@/app/_client/use-session-info';
import {
  AccountView,
  NETWORK_ERROR_MESSAGE,
  translateAuthError,
  type AccountSessionView,
  type AuthActionResult,
  type AuthErrorInput,
  type SignInInput,
  type SignUpInput,
} from '@/features/account';
import { hardNavigate } from './hard-navigate';
import { postTimezone } from './timezone-api';
import { UnsyncedSignOutDialog } from './unsynced-signout-dialog';

const SIGN_OUT_CANCELLED: AuthActionResult = {
  ok: false,
  message: 'Você continua conectado. O progresso será salvo quando houver conexão.',
};

/** Tudo que muda quando a identidade muda (convidado -> conta, entrar, sair). */
const IDENTITY_QUERY_KEYS = [
  queryKeys.profile,
  queryKeys.progress,
  queryKeys.league,
  queryKeys.shop,
  queryKeys.session,
] as const;

const subscribeNoop = (): (() => void) => () => undefined;
const readBrowserTimezone = (): string | null => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
};

/** Fuso do navegador, lido só no cliente (no SSR é `null`, sem mismatch de hidratação). */
function useDetectedTimezone(): string | null {
  return React.useSyncExternalStore(subscribeNoop, readBrowserTimezone, () => null);
}

/**
 * Composition Root de `/conta`: liga a feature `account` ao Better Auth e às APIs.
 * - Criar conta / Entrar: o servidor converte o convidado no hook `onLinkAccount` (cadastro migra
 *   XP, gemas e trilha; entrar em conta existente migra só a trilha). Depois disso, enviamos a
 *   trilha do `localStorage` (`syncTrailProgress`, sem single-flight para não reaproveitar um
 *   envio feito ainda com a sessão antiga) e invalidamos perfil, trilha, liga, loja e sessão.
 * - Sair: 1) sincroniza a trilha local (exige `synced`; se `offline`, pede confirmação para não
 *   perder progresso); 2) encerra a sessão; 3) limpa a trilha local (`reset()` da porta, que apaga a
 *   chave) e o cache do tema, para o próximo convidado não herdar nem reenviar a trilha da conta;
 *   4) navegação COMPLETA para `/aprender`, onde o `GuestSessionBootstrap` cria um novo convidado
 *   (ver `hard-navigate.ts`).
 * - Idempotency-Key do fuso: uma por valor escolhido, reutilizada até sucesso/recusa de regra.
 * - Falhas nunca limpam os formulários (o estado fica nos componentes da feature).
 */
export function AccountRoot(): React.JSX.Element {
  const queryClient = useQueryClient();
  const detectedTimezone = useDetectedTimezone();
  const session = useSessionInfo();
  const hasSession = session.data?.hasSession === true;
  const [confirmSignOut, setConfirmSignOut] = React.useState<((confirmed: boolean) => void) | null>(
    null
  );
  const timezoneKeys = React.useRef(createAttemptKeys()).current;
  const profile = useQuery({
    queryKey: queryKeys.profile,
    queryFn: gamificationApi.fetchProfile,
    enabled: hasSession,
  });
  const progress = useQuery({
    queryKey: queryKeys.progress,
    queryFn: gamificationApi.fetchProgress,
    enabled: hasSession,
  });

  const refreshIdentity = React.useCallback(async (): Promise<void> => {
    await syncTrailProgress({ port: getTrailProgressPort(), api: gamificationApi });
    await Promise.all(
      IDENTITY_QUERY_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey }))
    );
  }, [queryClient]);

  const runAuth = React.useCallback(
    async (
      call: () => Promise<{ error: AuthErrorInput | null }>,
      onSuccess: () => Promise<void>
    ): Promise<AuthActionResult> => {
      let error: AuthErrorInput | null;
      try {
        ({ error } = await call());
      } catch {
        return { ok: false, message: NETWORK_ERROR_MESSAGE };
      }
      if (error) return translateAuthError(error);
      await onSuccess();
      return { ok: true };
    },
    []
  );

  const onSignUp = React.useCallback(
    (input: SignUpInput) => runAuth(() => authClient.signUp.email(input), refreshIdentity),
    [runAuth, refreshIdentity]
  );
  const onSignIn = React.useCallback(
    (input: SignInInput) => runAuth(() => authClient.signIn.email(input), refreshIdentity),
    [runAuth, refreshIdentity]
  );
  const onSignOut = React.useCallback(async (): Promise<AuthActionResult> => {
    const port = getTrailProgressPort();
    const sync = await syncTrailProgress({ port, api: gamificationApi });
    if (sync !== 'synced') {
      const confirmed = await new Promise<boolean>((resolve) => {
        setConfirmSignOut(() => (answer: boolean) => {
          setConfirmSignOut(null);
          resolve(answer);
        });
      });
      if (!confirmed) return SIGN_OUT_CANCELLED;
    }
    return runAuth(
      () => authClient.signOut(),
      async () => {
        port.reset();
        clearBoardThemeCache();
        hardNavigate('/aprender');
      }
    );
  }, [runAuth]);
  const onChangeTimezone = React.useCallback(
    async (timezone: string) => {
      const scope = `timezone:${timezone}`;
      const result = await postTimezone(
        timezone,
        undefined,
        timezoneKeys.createKeyForAttempt(scope)
      );
      // Chave nova só depois de resultado definitivo (sucesso ou recusa de regra); falha de
      // rede/servidor mantém a chave: o reenvio é deduplicado pelo servidor.
      if (result.ok || result.code !== undefined) timezoneKeys.release(scope);
      if (result.ok) await queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      return result;
    },
    [queryClient, timezoneKeys]
  );

  const sessionError = session.data === undefined && session.isError;
  // Em erro de leitura NÃO se sabe se é convidado ou conta: nada de formulários de convidado.
  const sessionView: AccountSessionView =
    session.data === undefined
      ? { kind: 'loading' }
      : !session.data.hasSession || session.data.isAnonymous
        ? { kind: 'guest' }
        : {
            kind: 'member',
            name: session.data.name ?? 'Jogador',
            email: session.data.email ?? '',
          };

  const summary =
    profile.data && progress.data
      ? {
          xpTotal: profile.data.xpTotal,
          streakCount: profile.data.streak.count,
          completedLessons: progress.data.completedLessonIds.length,
        }
      : null;

  return (
    <>
      <AccountView
        session={sessionView}
        sessionError={sessionError}
        onRetrySession={() => void session.refetch()}
        summary={summary}
        currentTimezone={profile.data?.streak.timezone ?? null}
        detectedTimezone={detectedTimezone}
        onSignUp={onSignUp}
        onSignIn={onSignIn}
        onSignOut={onSignOut}
        onChangeTimezone={onChangeTimezone}
      />
      {confirmSignOut ? (
        <UnsyncedSignOutDialog
          onConfirm={() => confirmSignOut(true)}
          onCancel={() => confirmSignOut(false)}
        />
      ) : null}
    </>
  );
}

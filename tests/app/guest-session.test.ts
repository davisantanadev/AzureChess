import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ensureGuestSession,
  readSessionInfo,
  type GuestAuthClient,
} from '@/app/_client/guest-session';
import { queryKeys } from '@/app/_client/query-keys';

const syncMock = vi.hoisted(() => vi.fn(async () => 'synced'));
vi.mock('@/app/_client/progress-sync', () => ({ syncTrailProgressOnce: syncMock }));
vi.mock('@/adapters/auth/auth-client', () => ({ authClient: {} }));

import { resetGuestBootstrapForTests, runGuestBootstrap } from '@/app/guest-session-bootstrap';

function fakeAuth(options: {
  session?: 'none' | 'guest' | 'network-error';
  signInErrors?: (number | undefined)[];
}) {
  const errors = [...(options.signInErrors ?? [])];
  const anonymous = vi.fn(async () => {
    const status = errors.shift();
    return status === undefined && errors.length === 0 && !options.signInErrors?.length
      ? { data: {}, error: null }
      : { data: null, error: { status } };
  });
  const getSession = vi.fn(async () => {
    if (options.session === 'network-error') return { data: null, error: { status: 0 } };
    if (options.session === 'guest') {
      return { data: { user: { isAnonymous: true, name: 'Convidado' } }, error: null };
    }
    return { data: null, error: null };
  });
  const auth: GuestAuthClient = { getSession, signIn: { anonymous } };
  return { auth, anonymous, getSession };
}

describe('ensureGuestSession', () => {
  it('com sessão existente não cria outra', async () => {
    const { auth, anonymous } = fakeAuth({ session: 'guest' });
    expect(await ensureGuestSession(auth)).toBe('existing');
    expect(anonymous).not.toHaveBeenCalled();
  });

  it('sem sessão cria anônima exatamente uma vez', async () => {
    const { auth, anonymous } = fakeAuth({ session: 'none' });
    expect(await ensureGuestSession(auth)).toBe('created');
    expect(anonymous).toHaveBeenCalledTimes(1);
  });

  it('429 repete com backoff exponencial e limita as tentativas (sem loop)', async () => {
    const { auth, anonymous } = fakeAuth({ session: 'none', signInErrors: [429, 429, 429, 429] });
    const sleep = vi.fn<(ms: number) => Promise<void>>(async () => undefined);
    expect(await ensureGuestSession(auth, { sleep, baseDelayMs: 100, maxAttempts: 3 })).toBe(
      'failed'
    );
    expect(anonymous).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls.map((c) => c[0])).toEqual([100, 200]);
  });

  it('429 seguido de sucesso cria a sessão', async () => {
    const { auth, anonymous } = fakeAuth({ session: 'none', signInErrors: [429] });
    anonymous.mockResolvedValueOnce({ data: null, error: { status: 429 } });
    anonymous.mockResolvedValueOnce({ data: {}, error: null });
    expect(await ensureGuestSession(auth, { sleep: async () => undefined })).toBe('created');
    expect(anonymous).toHaveBeenCalledTimes(2);
  });

  it('erro diferente de 429 não repete', async () => {
    const { auth, anonymous } = fakeAuth({ session: 'none', signInErrors: [500] });
    expect(await ensureGuestSession(auth, { sleep: async () => undefined })).toBe('failed');
    expect(anonymous).toHaveBeenCalledTimes(1);
  });

  it('falha ao ler a sessão não tenta criar uma nova', async () => {
    const { auth, anonymous } = fakeAuth({ session: 'network-error' });
    expect(await ensureGuestSession(auth)).toBe('failed');
    expect(anonymous).not.toHaveBeenCalled();
  });
});

describe('readSessionInfo', () => {
  it('distingue convidado, membro e sem sessão', async () => {
    expect(await readSessionInfo(fakeAuth({ session: 'none' }).auth)).toEqual({
      hasSession: false,
    });
    expect(await readSessionInfo(fakeAuth({ session: 'guest' }).auth)).toEqual({
      hasSession: true,
      isAnonymous: true,
      name: 'Convidado',
    });
  });
});

describe('runGuestBootstrap', () => {
  beforeEach(() => {
    resetGuestBootstrapForTests();
    syncMock.mockClear();
  });

  it('roda uma única vez por aba (chamadas repetidas/StrictMode) e invalida as queries', async () => {
    const queryClient = new QueryClient();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { auth, anonymous, getSession } = fakeAuth({ session: 'none' });
    await Promise.all([runGuestBootstrap(queryClient, auth), runGuestBootstrap(queryClient, auth)]);
    await runGuestBootstrap(queryClient, auth);
    expect(getSession).toHaveBeenCalledTimes(1);
    expect(anonymous).toHaveBeenCalledTimes(1);
    expect(syncMock).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it('falha de sessão não sincroniza e marca a sessão como "settled"', async () => {
    const queryClient = new QueryClient();
    const { auth } = fakeAuth({ session: 'network-error' });
    await runGuestBootstrap(queryClient, auth);
    expect(syncMock).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(queryKeys.session)).toEqual({
      hasSession: false,
      settled: true,
    });
  });
});

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { queryKeys } from '@/app/_client/query-keys';

const authMock = vi.hoisted(() => ({
  getSession: vi.fn(),
  signIn: { anonymous: vi.fn() },
}));
vi.mock('@/adapters/auth/auth-client', () => ({ authClient: authMock }));
const syncMock = vi.hoisted(() => vi.fn(async () => 'synced'));
vi.mock('@/app/_client/progress-sync', () => ({ syncTrailProgressOnce: syncMock }));
vi.mock('@/shared/design-system/gamification-hud', () => ({
  GamificationHud: (p: { data: { status: string } }) => (
    <div data-testid="hud">{p.data.status}</div>
  ),
}));

import { GamificationHudSlot } from '@/app/_client/gamification-hud-slot';
import {
  GuestSessionBootstrap,
  MAX_BOOTSTRAP_ATTEMPTS,
  resetGuestBootstrapForTests,
  runGuestBootstrap,
} from '@/app/guest-session-bootstrap';

const offline = { data: null, error: { status: 0, message: 'offline' } };
const guest = { data: { user: { isAnonymous: true, name: 'Convidado' } }, error: null };
const noSession = { data: null, error: null };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function wrap(client: QueryClient, ui: React.ReactNode) {
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>;
}

describe('bootstrap resiliente (I3)', () => {
  beforeEach(() => {
    resetGuestBootstrapForTests();
    authMock.getSession.mockReset();
    authMock.signIn.anonymous.mockReset();
    syncMock.mockClear();
  });
  afterEach(cleanup);

  it('falha offline e tenta de novo no evento online, criando a sessão', async () => {
    authMock.getSession.mockResolvedValueOnce(offline).mockResolvedValue(guest);
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    render(wrap(client, <GuestSessionBootstrap />));
    await waitFor(() =>
      expect(client.getQueryData(queryKeys.session)).toMatchObject({ settled: true })
    );
    window.dispatchEvent(new Event('online'));
    await waitFor(() => expect(invalidate).toHaveBeenCalled());
    expect(authMock.getSession).toHaveBeenCalledTimes(2);
    expect(syncMock).toHaveBeenCalledTimes(1);
  });

  it('visibilitychange e focus também reentram; aba oculta não', async () => {
    authMock.getSession.mockResolvedValue(offline);
    render(wrap(new QueryClient(), <GuestSessionBootstrap />));
    await waitFor(() => expect(authMock.getSession).toHaveBeenCalledTimes(1));
    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => expect(authMock.getSession).toHaveBeenCalledTimes(2));
    window.dispatchEvent(new Event('focus'));
    await waitFor(() => expect(authMock.getSession).toHaveBeenCalledTimes(3));
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    await wait(30);
    expect(authMock.getSession).toHaveBeenCalledTimes(3);
  });

  it('tem teto: eventos repetidos não viram loop', async () => {
    authMock.getSession.mockResolvedValue(offline);
    render(wrap(new QueryClient(), <GuestSessionBootstrap />));
    for (let i = 0; i < MAX_BOOTSTRAP_ATTEMPTS + 5; i += 1) {
      window.dispatchEvent(new Event('online'));
      await wait(10);
    }
    await wait(30);
    expect(authMock.getSession).toHaveBeenCalledTimes(MAX_BOOTSTRAP_ATTEMPTS);
  });

  it('HUD com o bootstrap do layout, sem sessão, vira "unavailable" após falha', async () => {
    authMock.getSession.mockResolvedValue(noSession);
    authMock.signIn.anonymous.mockResolvedValue({ data: null, error: { status: 500 } });
    render(
      wrap(
        new QueryClient(),
        <>
          <GuestSessionBootstrap />
          <GamificationHudSlot />
        </>
      )
    );
    await waitFor(() => expect(authMock.signIn.anonymous).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByTestId('hud')).toHaveTextContent('unavailable'));
  });

  it('com o teto esgotado o HUD não fica em "loading" para sempre', async () => {
    authMock.getSession.mockResolvedValue(noSession);
    authMock.signIn.anonymous.mockResolvedValue({ data: null, error: { status: 500 } });
    const client = new QueryClient();
    for (let i = 0; i < MAX_BOOTSTRAP_ATTEMPTS; i += 1) await runGuestBootstrap(client);
    render(wrap(new QueryClient(), <GamificationHudSlot />));
    await waitFor(() => expect(screen.getByTestId('hud')).toHaveTextContent('unavailable'));
  });
});

describe('corrida entre abas (Web Locks)', () => {
  beforeEach(() => {
    authMock.getSession.mockReset();
    authMock.signIn.anonymous.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('serializa a criação: a 2a aba vê a sessão criada pela 1a e não cria outra', async () => {
    let hasSession = false;
    authMock.getSession.mockImplementation(async () => (hasSession ? guest : noSession));
    authMock.signIn.anonymous.mockImplementation(async () => {
      await wait(10);
      hasSession = true;
      return { data: {}, error: null };
    });
    // Fila que imita navigator.locks (uma aba por vez, mesmo nome de lock).
    let tail: Promise<unknown> = Promise.resolve();
    vi.stubGlobal('navigator', {
      locks: {
        request: <T,>(_name: string, callback: () => Promise<T>): Promise<T> => {
          const run = tail.then(callback);
          tail = run.catch(() => undefined);
          return run;
        },
      },
    });
    // Duas "abas" = duas instâncias isoladas do módulo (estado de módulo por aba).
    vi.resetModules();
    const tabA = await import('@/app/guest-session-bootstrap');
    vi.resetModules();
    const tabB = await import('@/app/guest-session-bootstrap');
    await Promise.all([
      tabA.runGuestBootstrap(new QueryClient()),
      tabB.runGuestBootstrap(new QueryClient()),
    ]);
    expect(authMock.signIn.anonymous).toHaveBeenCalledTimes(1);
  });
});

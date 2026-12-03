import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const authMock = vi.hoisted(() => ({
  getSession: vi.fn(),
  signIn: { anonymous: vi.fn() },
}));
vi.mock('@/adapters/auth/auth-client', () => ({ authClient: authMock }));
vi.mock('@/app/_client/progress-sync', () => ({ syncTrailProgressOnce: vi.fn(async () => 'x') }));
vi.mock('next/navigation', () => ({ usePathname: () => '/x' }));
vi.mock('@/shared/design-system/gamification-hud', () => ({
  GamificationHud: () => <div data-testid="hud" />,
}));

import { BoardThemeSync } from '@/app/_client/board-theme-sync';
import { GuestSessionBootstrap, resetGuestBootstrapForTests } from '@/app/guest-session-bootstrap';
import { ShopRoot } from '@/app/loja/_components/shop-root';
import { LeaguesRoot } from '@/app/ligas/_components/leagues-root';
import { AccountRoot } from '@/app/conta/_components/account-root';

const guest = { data: { user: { isAnonymous: true, name: '' } }, error: null };
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

function newClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

describe('sessão: uma chave, uma queryFn', () => {
  beforeEach(() => {
    resetGuestBootstrapForTests();
    authMock.getSession.mockReset();
    authMock.signIn.anonymous.mockReset();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json({ error: { code: 'NOT_FOUND', message: 'x' } }, 404))
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('loja + tema + ligas + conta + HUD: nenhuma query de sessão sem queryFn', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warns = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    authMock.getSession.mockResolvedValue(guest);
    const client = newClient();
    render(
      <QueryClientProvider client={client}>
        <BoardThemeSync />
        <ShopRoot />
        <LeaguesRoot />
        <AccountRoot />
      </QueryClientProvider>
    );
    await waitFor(() => expect(authMock.getSession).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 30));
    const sessionQueries = client
      .getQueryCache()
      .findAll()
      .filter((q) => q.queryKey[0] === 'session');
    expect(sessionQueries.map((q) => q.queryKey)).toEqual([['session']]);
    const logged = [...errors.mock.calls, ...warns.mock.calls].flat().map(String).join('\n');
    expect(logged).not.toMatch(/No queryFn/);
  });

  it('/ligas: bootstrap falho vira erro com "Tentar de novo" (não trava em carregando) e o retry recupera', async () => {
    const user = userEvent.setup();
    authMock.getSession.mockResolvedValue({ data: null, error: null });
    authMock.signIn.anonymous.mockResolvedValue({ data: null, error: { status: 500 } });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url === '/api/leagues/current'
          ? json({
              cohortId: 'c',
              weekKey: '2026-W49',
              tier: 'peao',
              endsAtMs: Date.now() + 86_400_000,
              standings: [
                {
                  userId: 'u1',
                  displayName: 'Ana',
                  weeklyXp: 10,
                  updatedAtMs: 1,
                  rank: 1,
                  zone: 'promotion',
                  isCurrentUser: true,
                },
              ],
            })
          : json({ error: { code: 'NOT_FOUND', message: 'x' } }, 404)
      )
    );
    render(
      <QueryClientProvider client={newClient()}>
        <GuestSessionBootstrap />
        <LeaguesRoot />
      </QueryClientProvider>
    );
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    // Fica no erro: não volta para "Carregando a liga..." sozinho.
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(screen.queryByText('Carregando a liga...')).toBeNull();

    authMock.getSession.mockResolvedValue(guest);
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Ana')).toBeInTheDocument();
  });

  it('/ligas: getSession com erro de rede mostra erro e o retry recupera', async () => {
    const user = userEvent.setup();
    authMock.getSession.mockRejectedValueOnce(new Error('rede')).mockResolvedValue(guest);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        json({
          cohortId: 'c',
          weekKey: '2026-W49',
          tier: 'peao',
          endsAtMs: Date.now() + 86_400_000,
          standings: [
            {
              userId: 'u1',
              displayName: 'Bia',
              weeklyXp: 1,
              updatedAtMs: 1,
              rank: 1,
              zone: 'safe',
              isCurrentUser: true,
            },
          ],
        })
      )
    );
    render(
      <QueryClientProvider client={newClient()}>
        <LeaguesRoot />
      </QueryClientProvider>
    );
    await user.click(await screen.findByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Bia')).toBeInTheDocument();
  });
});

describe('criação de convidado só nas rotas com bootstrap', () => {
  beforeEach(() => {
    resetGuestBootstrapForTests();
    authMock.getSession.mockReset();
    authMock.signIn.anonymous.mockReset();
    authMock.getSession.mockResolvedValue({ data: null, error: null });
    authMock.signIn.anonymous.mockResolvedValue({ data: null, error: { status: 500 } });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json({}, 404))
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('RootLayout (BoardThemeSync) + HUD sem bootstrap: NÃO chama signIn.anonymous', async () => {
    render(
      <QueryClientProvider client={newClient()}>
        <BoardThemeSync />
        <ShopRoot />
      </QueryClientProvider>
    );
    await waitFor(() => expect(authMock.getSession).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(authMock.signIn.anonymous).not.toHaveBeenCalled();
  });

  it('com GuestSessionBootstrap (layout de /aprender, /loja...) cria o convidado', async () => {
    render(
      <QueryClientProvider client={newClient()}>
        <BoardThemeSync />
        <GuestSessionBootstrap />
      </QueryClientProvider>
    );
    await waitFor(() => expect(authMock.signIn.anonymous).toHaveBeenCalled());
  });
});

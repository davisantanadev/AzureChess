import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const authMock = vi.hoisted(() => ({
  getSession: vi.fn(),
  signIn: { anonymous: vi.fn() },
}));
vi.mock('@/adapters/auth/auth-client', () => ({ authClient: authMock }));

import { BoardThemeSync, applyBoardTheme } from '@/app/_client/board-theme-sync';

const html = () => document.documentElement;

function profileWith(equippedBoardTheme: string) {
  return {
    xpTotal: 0,
    gems: 0,
    hearts: 5,
    maxHearts: 5,
    nextRefillInMs: null,
    isPremium: false,
    streak: {
      count: 0,
      atRisk: false,
      wouldUseFreeze: false,
      freezes: 0,
      maxFreezes: 2,
      timezone: 'UTC',
    },
    equippedBoardTheme,
    ownedItemIds: [],
    leagueTier: 'peao',
  };
}

function mount(client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  const utils = render(
    <QueryClientProvider client={client}>
      <BoardThemeSync />
    </QueryClientProvider>
  );
  return { client, ...utils };
}

function stubProfile(theme: string) {
  const fetchMock = vi.fn(
    async () => new Response(JSON.stringify(profileWith(theme)), { status: 200 })
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('BoardThemeSync', () => {
  beforeEach(() => {
    html().removeAttribute('data-board-theme');
    authMock.getSession.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('aplica data-board-theme no <html> com o tema equipado do perfil', async () => {
    authMock.getSession.mockResolvedValue({ data: { user: { isAnonymous: true } }, error: null });
    stubProfile('board_theme_royal_night');
    mount();
    await waitFor(() =>
      expect(html()).toHaveAttribute('data-board-theme', 'board_theme_royal_night')
    );
  });

  it('azure_slate (padrão) remove o atributo', async () => {
    html().setAttribute('data-board-theme', 'board_theme_emerald');
    authMock.getSession.mockResolvedValue({ data: { user: { isAnonymous: true } }, error: null });
    stubProfile('azure_slate');
    mount();
    await waitFor(() => expect(html()).not.toHaveAttribute('data-board-theme'));
  });

  it('troca de tema (cache do perfil atualizado) reflete no <html>', async () => {
    authMock.getSession.mockResolvedValue({ data: { user: { isAnonymous: true } }, error: null });
    const fetchMock = stubProfile('board_theme_emerald');
    const { client } = mount();
    await waitFor(() => expect(html()).toHaveAttribute('data-board-theme', 'board_theme_emerald'));

    fetchMock.mockImplementation(
      async () =>
        new Response(JSON.stringify(profileWith('board_theme_classic_wood')), { status: 200 })
    );
    await client.invalidateQueries({ queryKey: ['gamification', 'profile'] });
    await waitFor(() =>
      expect(html()).toHaveAttribute('data-board-theme', 'board_theme_classic_wood')
    );
  });

  it('sem sessão: não busca o perfil e mantém o padrão', async () => {
    authMock.getSession.mockResolvedValue({ data: null, error: null });
    const fetchMock = stubProfile('board_theme_emerald');
    mount();
    await waitFor(() => expect(authMock.getSession).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(html()).not.toHaveAttribute('data-board-theme');
  });

  it('falha ao carregar o perfil (401): mantém o padrão', async () => {
    authMock.getSession.mockResolvedValue({ data: { user: { isAnonymous: true } }, error: null });
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: { code: 'UNAUTHENTICATED', message: 'x' } }), {
          status: 401,
        })
    );
    vi.stubGlobal('fetch', fetchMock);
    mount();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(html()).not.toHaveAttribute('data-board-theme');
  });

  it('ao desmontar volta ao padrão', async () => {
    authMock.getSession.mockResolvedValue({ data: { user: { isAnonymous: true } }, error: null });
    stubProfile('board_theme_emerald');
    const { unmount } = mount();
    await waitFor(() => expect(html()).toHaveAttribute('data-board-theme', 'board_theme_emerald'));
    unmount();
    expect(html()).not.toHaveAttribute('data-board-theme');
  });

  it('applyBoardTheme: undefined e azure_slate removem; outros definem', () => {
    applyBoardTheme('board_theme_emerald');
    expect(html()).toHaveAttribute('data-board-theme', 'board_theme_emerald');
    applyBoardTheme(undefined);
    expect(html()).not.toHaveAttribute('data-board-theme');
    applyBoardTheme('board_theme_emerald');
    applyBoardTheme('azure_slate');
    expect(html()).not.toHaveAttribute('data-board-theme');
  });
});

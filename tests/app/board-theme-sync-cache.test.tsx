import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const authMock = vi.hoisted(() => ({ getSession: vi.fn(), signIn: { anonymous: vi.fn() } }));
vi.mock('@/adapters/auth/auth-client', () => ({ authClient: authMock }));
vi.mock('@/app/_client/progress-sync', () => ({ syncTrailProgressOnce: vi.fn(async () => 'x') }));

import { GuestSessionBootstrap, resetGuestBootstrapForTests } from '@/app/guest-session-bootstrap';
import { BoardThemeSync, clearBoardThemeCache } from '@/app/_client/board-theme-sync';
import { BOARD_THEME_STORAGE_KEY } from '@/shared/design-system/preferences-bootstrap';

const html = () => document.documentElement;
const guest = { data: { user: { isAnonymous: true } }, error: null };

function stubProfile(theme: string) {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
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
            equippedBoardTheme: theme,
            ownedItemIds: [],
            leagueTier: 'peao',
          }),
          { status: 200 }
        )
    )
  );
}

function mount() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <GuestSessionBootstrap />
      <BoardThemeSync />
    </QueryClientProvider>
  );
}

describe('BoardThemeSync: cache do tema (sem flash)', () => {
  beforeEach(() => {
    resetGuestBootstrapForTests();
    html().removeAttribute('data-board-theme');
    localStorage.clear();
    authMock.getSession.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('grava o tema equipado quando o perfil chega', async () => {
    authMock.getSession.mockResolvedValue(guest);
    stubProfile('board_theme_emerald');
    mount();
    await waitFor(() =>
      expect(localStorage.getItem(BOARD_THEME_STORAGE_KEY)).toBe('board_theme_emerald')
    );
  });

  it('enquanto o perfil não chega, NÃO remove o atributo aplicado pelo script do <head>', async () => {
    html().setAttribute('data-board-theme', 'board_theme_emerald');
    authMock.getSession.mockResolvedValue(guest);
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => undefined))
    );
    mount();
    await waitFor(() => expect(authMock.getSession).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(html()).toHaveAttribute('data-board-theme', 'board_theme_emerald');
  });

  it('a verdade é o perfil: tema do cache diferente do perfil é corrigido', async () => {
    localStorage.setItem(BOARD_THEME_STORAGE_KEY, 'board_theme_emerald');
    html().setAttribute('data-board-theme', 'board_theme_emerald');
    authMock.getSession.mockResolvedValue(guest);
    stubProfile('board_theme_royal_night');
    mount();
    await waitFor(() =>
      expect(html()).toHaveAttribute('data-board-theme', 'board_theme_royal_night')
    );
    expect(localStorage.getItem(BOARD_THEME_STORAGE_KEY)).toBe('board_theme_royal_night');
  });

  it('confirmado sem sessão: limpa atributo e cache', async () => {
    localStorage.setItem(BOARD_THEME_STORAGE_KEY, 'board_theme_emerald');
    html().setAttribute('data-board-theme', 'board_theme_emerald');
    authMock.getSession.mockResolvedValue({ data: null, error: null });
    authMock.signIn.anonymous.mockResolvedValue({ data: null, error: { status: 500 } });
    stubProfile('board_theme_emerald');
    mount();
    await waitFor(() => expect(localStorage.getItem(BOARD_THEME_STORAGE_KEY)).toBeNull());
    expect(html()).not.toHaveAttribute('data-board-theme');
  });

  it('clearBoardThemeCache remove a chave', () => {
    localStorage.setItem(BOARD_THEME_STORAGE_KEY, 'board_theme_emerald');
    clearBoardThemeCache();
    expect(localStorage.getItem(BOARD_THEME_STORAGE_KEY)).toBeNull();
  });
});

describe('BoardThemeSync em rota sem bootstrap (/, /design-system)', () => {
  beforeEach(() => {
    resetGuestBootstrapForTests();
    html().removeAttribute('data-board-theme');
    localStorage.clear();
    authMock.getSession.mockReset();
    authMock.signIn.anonymous.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('sem sessão e sem bootstrap: não cria convidado e NÃO apaga o cache nem o atributo', async () => {
    localStorage.setItem(BOARD_THEME_STORAGE_KEY, 'board_theme_emerald');
    html().setAttribute('data-board-theme', 'board_theme_emerald');
    authMock.getSession.mockResolvedValue({ data: null, error: null });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <BoardThemeSync />
      </QueryClientProvider>
    );
    await waitFor(() => expect(authMock.getSession).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(authMock.signIn.anonymous).not.toHaveBeenCalled();
    expect(localStorage.getItem(BOARD_THEME_STORAGE_KEY)).toBe('board_theme_emerald');
    expect(html()).toHaveAttribute('data-board-theme', 'board_theme_emerald');
  });

  it('com sessão de conta: o perfil define o tema', async () => {
    authMock.getSession.mockResolvedValue({
      data: { user: { isAnonymous: false, name: 'Ana', email: 'a@b.c' } },
      error: null,
    });
    stubProfile('board_theme_royal_night');
    render(
      <QueryClientProvider client={new QueryClient()}>
        <BoardThemeSync />
      </QueryClientProvider>
    );
    await waitFor(() =>
      expect(html()).toHaveAttribute('data-board-theme', 'board_theme_royal_night')
    );
  });
});

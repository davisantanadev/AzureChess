import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHOP_CATALOG } from '@/core';

const authMock = vi.hoisted(() => ({
  getSession: vi.fn(),
  signIn: { anonymous: vi.fn() },
}));
vi.mock('@/adapters/auth/auth-client', () => ({ authClient: authMock }));
vi.mock('@/app/_client/progress-sync', () => ({ syncTrailProgressOnce: vi.fn(async () => 'x') }));
vi.mock('next/navigation', () => ({ usePathname: () => '/loja' }));
vi.mock('@/shared/design-system/gamification-hud', () => ({
  GamificationHud: () => <div data-testid="hud" />,
}));

import LojaLayout from '@/app/loja/layout';
import LojaPage, { metadata } from '@/app/loja/page';
import { ShopRoot, newIdempotencyKey } from '@/app/loja/_components/shop-root';
import { resetGuestBootstrapForTests } from '@/app/guest-session-bootstrap';

interface ServerState {
  gems: number;
  equipped: string;
  owned: string[];
}

/** Servidor fake mínimo das APIs de loja; registra os pedidos para asserções. */
function stubServer(state: ServerState) {
  const calls: Array<{ url: string; method: string; headers: Headers; body: unknown }> = [];
  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    const headers = new Headers(init?.headers);
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ url, method, headers, body });
    if (url === '/api/shop') {
      return json({
        items: SHOP_CATALOG.map((i) => ({ ...i, owned: state.owned.includes(i.id) })),
        gems: state.gems,
        hearts: 3,
        maxHearts: 5,
        streakFreezes: 0,
        maxStreakFreezes: 2,
        ownedItemIds: state.owned,
        equippedBoardTheme: state.equipped,
        isPremium: false,
      });
    }
    if (url === '/api/shop/purchase') {
      const item = SHOP_CATALOG.find((i) => i.id === body.itemId);
      if (!item || state.gems < item.priceGems) {
        return json({ error: { code: 'INSUFFICIENT_GEMS', message: 'Gemas insuficientes.' } }, 422);
      }
      state.gems -= item.priceGems;
      state.owned.push(item.id);
      return json({
        itemId: item.id,
        gemsSpent: item.priceGems,
        gems: state.gems,
        hearts: 3,
        streakFreezes: 0,
        ownedItemIds: state.owned,
      });
    }
    if (url === '/api/shop/equip') {
      state.equipped = body.themeId;
      return json({ equippedBoardTheme: body.themeId });
    }
    if (url === '/api/gamification/profile') {
      return json({
        xpTotal: 0,
        gems: state.gems,
        hearts: 3,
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
        equippedBoardTheme: state.equipped,
        ownedItemIds: state.owned,
        leagueTier: 'peao',
      });
    }
    return json({ error: { code: 'NOT_FOUND', message: 'x' } }, 404);
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

function mountRoot() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  render(
    <QueryClientProvider client={client}>
      <ShopRoot />
    </QueryClientProvider>
  );
  return { client, invalidate };
}

describe('/loja: página e layout', () => {
  beforeEach(() => {
    resetGuestBootstrapForTests();
    authMock.getSession.mockReset();
    authMock.getSession.mockResolvedValue({ data: { user: { isAnonymous: true } }, error: null });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('metadata "Loja · AzureChess"', () => {
    expect(metadata).toEqual({ title: 'Loja · AzureChess' });
  });

  it('layout monta o GuestSessionBootstrap e renderiza os filhos', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LojaLayout>
          <p>conteudo</p>
        </LojaLayout>
      </QueryClientProvider>
    );
    expect(screen.getByText('conteudo')).toBeInTheDocument();
    await waitFor(() => expect(authMock.getSession).toHaveBeenCalled());
  });

  it('página: h1 Loja, navegação principal e HUD no topo', async () => {
    stubServer({ gems: 450, equipped: 'azure_slate', owned: [] });
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <LojaPage />
      </QueryClientProvider>
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Loja' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeInTheDocument();
    expect(await screen.findByTestId('hud')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Temas de Tabuleiro' })).toBeInTheDocument();
  });

  it('o RootLayout monta o BoardThemeSync dentro do QueryProvider', () => {
    const source = readFileSync(resolve(import.meta.dirname, '../../src/app/layout.tsx'), 'utf8');
    expect(source.indexOf('<QueryProvider>')).toBeLessThan(source.indexOf('<BoardThemeSync />'));
    expect(source).toContain('</QueryProvider>');
  });
});

describe('ShopRoot: compra e equipar ligados às APIs', () => {
  beforeEach(() => {
    resetGuestBootstrapForTests();
    authMock.getSession.mockReset();
    authMock.getSession.mockResolvedValue({ data: { user: { isAnonymous: true } }, error: null });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('compra com Idempotency-Key no header, atualiza o saldo e invalida profile e shop', async () => {
    const user = userEvent.setup();
    const state: ServerState = { gems: 450, equipped: 'azure_slate', owned: [] };
    const { calls } = stubServer(state);
    const { invalidate } = mountRoot();

    expect(await screen.findByTestId('shop-balance')).toHaveTextContent('450 gemas');
    await user.click(screen.getByRole('button', { name: 'Comprar Esmeralda Tática' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));

    await waitFor(() => expect(screen.getByTestId('shop-balance')).toHaveTextContent('150 gemas'));
    const purchase = calls.find((c) => c.url === '/api/shop/purchase');
    expect(purchase?.method).toBe('POST');
    expect(purchase?.body).toEqual({ itemId: 'board_theme_emerald' });
    expect(purchase?.headers.get('Idempotency-Key')).toMatch(/^[A-Za-z0-9_:-]{8,128}$/);
    const keys = invalidate.mock.calls.map((c) => JSON.stringify(c[0]?.queryKey));
    expect(keys).toContain(JSON.stringify(['gamification', 'profile']));
    expect(keys).toContain(JSON.stringify(['shop']));
    // Após a compra o tema aparece como "Equipar" (possuído), nunca equipado automaticamente.
    expect(
      within(screen.getByTestId('theme-card-board_theme_emerald')).getByRole('button', {
        name: 'Equipar Esmeralda Tática',
      })
    ).toBeEnabled();
  });

  it('cada clique usa uma Idempotency-Key diferente', async () => {
    expect(newIdempotencyKey()).not.toBe(newIdempotencyKey());
    const user = userEvent.setup();
    const state: ServerState = {
      gems: 450,
      equipped: 'azure_slate',
      owned: ['board_theme_emerald'],
    };
    const { calls } = stubServer(state);
    mountRoot();
    await user.click(await screen.findByRole('button', { name: 'Equipar Esmeralda Tática' }));
    await waitFor(() =>
      expect(
        within(screen.getByTestId('theme-card-board_theme_emerald')).getByRole('button', {
          name: 'Equipado',
        })
      ).toBeDisabled()
    );
    await user.click(screen.getByRole('button', { name: 'Equipar Azure Slate' }));
    await waitFor(() =>
      expect(
        within(screen.getByTestId('theme-card-azure_slate')).getByRole('button', {
          name: 'Equipado',
        })
      ).toBeDisabled()
    );
    const equips = calls.filter((c) => c.url === '/api/shop/equip');
    expect(equips).toHaveLength(2);
    expect(equips[0]?.body).toEqual({ themeId: 'board_theme_emerald' });
    expect(equips[0]?.headers.get('Idempotency-Key')).not.toBe(
      equips[1]?.headers.get('Idempotency-Key')
    );
  });

  it('422 INSUFFICIENT_GEMS do servidor vira mensagem em pt-BR', async () => {
    const user = userEvent.setup();
    const state: ServerState = { gems: 450, equipped: 'azure_slate', owned: [] };
    stubServer(state);
    mountRoot();
    await screen.findByTestId('shop-balance');
    await user.click(screen.getByRole('button', { name: 'Comprar Esmeralda Tática' }));
    state.gems = 10; // saldo caiu no servidor depois da leitura
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Você não tem gemas suficientes para essa compra.'
    );
  });

  it('sem sessão e sem bootstrap concluído: fica carregando, não quebra', async () => {
    authMock.getSession.mockResolvedValue({ data: null, error: null });
    stubServer({ gems: 0, equipped: 'azure_slate', owned: [] });
    mountRoot();
    await waitFor(() => expect(authMock.getSession).toHaveBeenCalled());
    expect(screen.queryByRole('heading', { name: 'Temas de Tabuleiro' })).toBeNull();
  });
});

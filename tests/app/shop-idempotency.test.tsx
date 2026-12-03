import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHOP_CATALOG } from '@/core';

const authMock = vi.hoisted(() => ({ getSession: vi.fn(), signIn: { anonymous: vi.fn() } }));
vi.mock('@/adapters/auth/auth-client', () => ({ authClient: authMock }));
vi.mock('@/app/_client/progress-sync', () => ({ syncTrailProgressOnce: vi.fn(async () => 'x') }));
vi.mock('next/navigation', () => ({ usePathname: () => '/loja' }));
vi.mock('@/shared/design-system/gamification-hud', () => ({
  GamificationHud: () => <div data-testid="hud" />,
}));

import { ShopRoot } from '@/app/loja/_components/shop-root';
import { createAttemptKeys } from '@/app/_client/attempt-keys';

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

function stub(purchase: () => Promise<Response>) {
  const purchaseKeys: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/shop') {
        return json({
          items: SHOP_CATALOG.map((i) => ({ ...i, owned: false })),
          gems: 900,
          hearts: 3,
          maxHearts: 5,
          streakFreezes: 0,
          maxStreakFreezes: 2,
          ownedItemIds: [],
          equippedBoardTheme: 'azure_slate',
          isPremium: false,
        });
      }
      if (url === '/api/shop/purchase') {
        purchaseKeys.push(new Headers(init?.headers).get('Idempotency-Key') ?? '');
        return purchase();
      }
      return json({ error: { code: 'NOT_FOUND', message: 'x' } }, 404);
    })
  );
  return purchaseKeys;
}

describe('createAttemptKeys', () => {
  it('reutiliza por escopo até release', () => {
    let n = 0;
    const keys = createAttemptKeys(() => `key-${(n += 1)}`);
    expect(keys.createKeyForAttempt('a')).toBe('key-1');
    expect(keys.createKeyForAttempt('a')).toBe('key-1');
    expect(keys.createKeyForAttempt('b')).toBe('key-2');
    keys.release('a');
    expect(keys.createKeyForAttempt('a')).toBe('key-3');
  });
});

describe('ShopRoot: Idempotency-Key por intenção (I3)', () => {
  beforeEach(() => {
    authMock.getSession.mockReset();
    authMock.getSession.mockResolvedValue({ data: { user: { isAnonymous: true } }, error: null });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('reenvio após falha de rede reutiliza a chave; compra concluída libera a chave', async () => {
    const user = userEvent.setup();
    let attempt = 0;
    const keys = stub(async () => {
      attempt += 1;
      if (attempt <= 2) throw new TypeError('offline');
      return json({
        itemId: 'board_theme_emerald',
        gemsSpent: 300,
        gems: 600,
        hearts: 3,
        streakFreezes: 0,
        ownedItemIds: ['board_theme_emerald'],
      });
    });
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <ShopRoot />
      </QueryClientProvider>
    );
    await user.click(await screen.findByRole('button', { name: 'Comprar Esmeralda Tática' }));
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));
    await waitFor(() => expect(keys).toHaveLength(2));
    await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));
    await waitFor(() => expect(keys).toHaveLength(3));
    expect(new Set(keys).size).toBe(1);
    expect(keys[0]).toMatch(/^[A-Za-z0-9_:-]{8,128}$/);
  });
});

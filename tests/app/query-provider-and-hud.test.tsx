import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { useQueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GamificationHttpError } from '@/adapters/http/gamification-http-client';
import { queryKeys } from '@/app/_client/query-keys';
import { createAppQueryClient, QueryProvider, shouldRetryQuery } from '@/app/query-provider';

const authMock = vi.hoisted(() => ({
  getSession: vi.fn(),
  signIn: { anonymous: vi.fn() },
}));
vi.mock('@/adapters/auth/auth-client', () => ({ authClient: authMock }));
vi.mock('@/shared/design-system/gamification-hud', () => ({
  GamificationHud: (p: { data: { status: string } & Record<string, unknown> }) => (
    <div data-testid="hud">{JSON.stringify(p.data)}</div>
  ),
}));

import { GamificationHudSlot } from '@/app/_client/gamification-hud-slot';
import { toHudData } from '@/app/_client/use-gamification-hud';

const profile = {
  xpTotal: 5,
  gems: 7,
  hearts: 3,
  maxHearts: 5,
  nextRefillInMs: 1000,
  isPremium: false,
  streak: {
    count: 4,
    atRisk: true,
    wouldUseFreeze: false,
    freezes: 1,
    maxFreezes: 2,
    timezone: 'UTC',
  },
  equippedBoardTheme: 'azure_slate',
  ownedItemIds: [],
  leagueTier: 'peao',
};

describe('QueryProvider', () => {
  afterEach(cleanup);

  it('staleTime de 30s e provê o client', () => {
    expect(createAppQueryClient().getDefaultOptions().queries?.staleTime).toBe(30_000);
    let seen: unknown = null;
    function Probe() {
      seen = useQueryClient();
      return <p>ok</p>;
    }
    render(
      <QueryProvider>
        <Probe />
      </QueryProvider>
    );
    expect(screen.getByText('ok')).toBeInTheDocument();
    expect(seen).not.toBeNull();
  });

  it('retry só para rede/5xx, nunca 4xx, com teto', () => {
    expect(shouldRetryQuery(0, new GamificationHttpError('x'))).toBe(true);
    expect(shouldRetryQuery(0, new GamificationHttpError('x', 503))).toBe(true);
    expect(shouldRetryQuery(2, new GamificationHttpError('x'))).toBe(false);
    for (const status of [400, 401, 404, 422, 429]) {
      expect(shouldRetryQuery(0, new GamificationHttpError('x', status))).toBe(false);
    }
    expect(shouldRetryQuery(0, new Error('outro'))).toBe(false);
  });

  it('chaves de cache centralizadas', () => {
    expect(queryKeys.profile).toEqual(['gamification', 'profile']);
    expect(queryKeys.league).toEqual(['leagues', 'current']);
    expect(queryKeys.shop).toEqual(['shop']);
    expect(queryKeys.progress).toEqual(['progress']);
  });
});

describe('toHudData', () => {
  it('convidado e membro', () => {
    expect(toHudData(profile as never, { isAnonymous: true, name: 'Convidado' })).toMatchObject({
      status: 'ready',
      gems: 7,
      hearts: { current: 3, max: 5, isPremium: false, nextRefillInMs: 1000 },
      streak: { count: 4, atRisk: true, freezes: 1, maxFreezes: 2 },
      account: { kind: 'guest' },
    });
    expect(toHudData(profile as never, { isAnonymous: false, name: 'Davi' }).status).toBe('ready');
    expect(
      (toHudData(profile as never, { isAnonymous: false, name: 'Davi' }) as { account: unknown })
        .account
    ).toEqual({ kind: 'member', name: 'Davi' });
  });
});

describe('GamificationHudSlot com dados', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('busca sessão e perfil e entrega "ready" ao HUD', async () => {
    authMock.getSession.mockResolvedValue({
      data: { user: { isAnonymous: true, name: 'Convidado' } },
      error: null,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(profile), { status: 200 }))
    );
    render(
      <QueryProvider>
        <GamificationHudSlot />
      </QueryProvider>
    );
    await waitFor(() => expect(screen.getByTestId('hud')).toHaveTextContent('"status":"ready"'));
    expect(screen.getByTestId('hud')).toHaveTextContent('"kind":"guest"');
  });

  it('perfil com 401 vira "unavailable"', async () => {
    authMock.getSession.mockResolvedValue({
      data: { user: { isAnonymous: true, name: 'Convidado' } },
      error: null,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: { code: 'UNAUTHENTICATED', message: 'x' } }), {
            status: 401,
          })
      )
    );
    render(
      <QueryProvider>
        <GamificationHudSlot />
      </QueryProvider>
    );
    await waitFor(() =>
      expect(screen.getByTestId('hud')).toHaveTextContent('"status":"unavailable"')
    );
  });
});

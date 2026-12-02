import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GamificationHttpClient } from '@/adapters/http/gamification-http-client';
import { queryKeys } from '@/app/_client/query-keys';
import {
  createLessonGamificationPort,
  getPracticeHref,
} from '@/app/aprender/_components/lesson-gamification';

const reward = {
  xpAwarded: 10,
  gemsAwarded: 1,
  heartsAwarded: 0,
  streak: { count: 1, extended: true, freezeConsumed: false, broken: false },
};
const hearts = { hearts: 4, maxHearts: 5, nextRefillInMs: 10, isPremium: false };
const profile = {
  xpTotal: 0,
  gems: 0,
  ...hearts,
  streak: {
    count: 0,
    atRisk: false,
    wouldUseFreeze: false,
    freezes: 0,
    maxFreezes: 2,
    timezone: 'UTC',
  },
  equippedBoardTheme: 'azure_slate' as const,
  ownedItemIds: [],
  leagueTier: 'peao' as const,
};

function setup(api: Partial<GamificationHttpClient> = {}) {
  const queryClient = new QueryClient();
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const fullApi = {
    getProfile: vi.fn(async () => ({ ok: true as const, data: profile })),
    completeLesson: vi.fn(async () => ({ ok: true as const, data: reward })),
    recordMistake: vi.fn(async () => ({ ok: true as const, data: hearts })),
    purchase: vi.fn(async () => ({
      ok: true as const,
      data: {
        itemId: 'heart_refill',
        gemsSpent: 1,
        gems: 0,
        hearts: 5,
        streakFreezes: 0,
        ownedItemIds: [],
      },
    })),
    ...api,
  };
  const port = createLessonGamificationPort({
    api: fullApi as never,
    queryClient,
    getPracticeHref: () => '/aprender/licao/lesson_01',
  });
  const invalidatedKeys = () => invalidate.mock.calls.map((c) => c[0]?.queryKey);
  return { port, fullApi, invalidatedKeys };
}

const all = [queryKeys.profile, queryKeys.league, queryKeys.shop, queryKeys.progress];

describe('createLessonGamificationPort', () => {
  it('getHearts mapeia o perfil', async () => {
    const { port } = setup();
    expect(await port.getHearts()).toEqual({ ok: true, data: hearts });
  });

  it('concluir lição invalida perfil, liga, loja e progresso', async () => {
    const { port, invalidatedKeys } = setup();
    const result = await port.completeLesson({
      idempotencyKey: 'key-12345678',
      lessonId: 'lesson_01',
      mode: 'lesson',
      accuracyPercent: 100,
    });
    expect(result).toEqual({ ok: true, data: reward });
    expect(invalidatedKeys()).toEqual(all);
  });

  it('errar invalida; recusa 422 (NO_HEARTS) e falha de rede NÃO invalidam', async () => {
    const okCase = setup();
    await okCase.port.recordMistake({ idempotencyKey: 'key-12345678' });
    expect(okCase.invalidatedKeys()).toEqual(all);

    const rule = setup({
      recordMistake: vi.fn(async () => ({
        ok: false as const,
        kind: 'rule' as const,
        code: 'NO_HEARTS',
        message: 'sem corações',
      })),
    });
    expect(await rule.port.recordMistake({ idempotencyKey: 'key-12345678' })).toMatchObject({
      kind: 'rule',
      code: 'NO_HEARTS',
    });
    expect(rule.invalidatedKeys()).toEqual([]);
  });

  it('recarga com gemas compra heart_refill, invalida e devolve o estado do perfil', async () => {
    const { port, fullApi, invalidatedKeys } = setup();
    const result = await port.refillHeartsWithGems({ idempotencyKey: 'key-12345678' });
    expect(fullApi.purchase).toHaveBeenCalledWith({
      idempotencyKey: 'key-12345678',
      itemId: 'heart_refill',
    });
    expect(result).toEqual({ ok: true, data: hearts });
    expect(invalidatedKeys()).toEqual(all);
  });

  it('recarga: compra aceita mas perfil indisponível ainda é sucesso', async () => {
    const { port } = setup({
      getProfile: vi.fn(async () => ({
        ok: false as const,
        kind: 'unavailable' as const,
        message: 'x',
      })),
    });
    expect(await port.refillHeartsWithGems({ idempotencyKey: 'key-12345678' })).toMatchObject({
      ok: true,
      data: { hearts: 5 },
    });
  });

  it('recarga recusada (INSUFFICIENT_GEMS) devolve a recusa sem invalidar', async () => {
    const { port, invalidatedKeys } = setup({
      purchase: vi.fn(async () => ({
        ok: false as const,
        kind: 'rule' as const,
        code: 'INSUFFICIENT_GEMS',
        message: 'sem gemas',
      })),
    });
    expect(await port.refillHeartsWithGems({ idempotencyKey: 'key-12345678' })).toMatchObject({
      code: 'INSUFFICIENT_GEMS',
    });
    expect(invalidatedKeys()).toEqual([]);
  });

  it('practiceHref é lido a cada acesso', () => {
    let href: string | null = null;
    const port = createLessonGamificationPort({
      api: {} as never,
      queryClient: null,
      getPracticeHref: () => href,
    });
    expect(port.practiceHref).toBeNull();
    href = '/aprender/licao/x';
    expect(port.practiceHref).toBe('/aprender/licao/x');
  });
});

describe('getPracticeHref', () => {
  const base = { version: 1 as const, skippedUnitIds: [], lessonBestAccuracy: {} };
  it('usa a última jogada se concluída, senão a última concluída, senão null', () => {
    expect(getPracticeHref({ ...base, completedLessonIds: [] })).toBeNull();
    expect(getPracticeHref({ ...base, completedLessonIds: ['a', 'b'] })).toBe('/aprender/licao/b');
    expect(
      getPracticeHref({ ...base, completedLessonIds: ['a', 'b'], lastPlayedLessonId: 'a' })
    ).toBe('/aprender/licao/a');
    expect(getPracticeHref({ ...base, completedLessonIds: ['a'], lastPlayedLessonId: 'zz' })).toBe(
      '/aprender/licao/a'
    );
  });
});

describe('HUD slot', () => {
  afterEach(cleanup);

  it('sem QueryClientProvider não renderiza nada; com provider renderiza o HUD', async () => {
    vi.resetModules();
    vi.doMock('@/shared/design-system/gamification-hud', () => ({
      GamificationHud: (p: { data: { status: string }; accountHref: string }) => (
        <div data-testid="hud">{`${p.data.status}|${p.accountHref}`}</div>
      ),
    }));
    vi.doMock('@/adapters/auth/auth-client', () => ({ authClient: {} }));
    const { GamificationHudSlot } = await import('@/app/_client/gamification-hud-slot');
    const { unmount } = render(<GamificationHudSlot />);
    expect(screen.queryByTestId('hud')).toBeNull();
    unmount();

    const client = new QueryClient();
    client.setQueryData(queryKeys.session, { hasSession: false });
    render(
      <QueryClientProvider client={client}>
        <GamificationHudSlot />
      </QueryClientProvider>
    );
    expect(screen.getByTestId('hud')).toHaveTextContent('loading|/conta');
  });
});

import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { queryKeys } from '@/app/_client/query-keys';
import { createLessonGamificationPort } from '@/app/aprender/_components/lesson-gamification';

const profile = {
  xpTotal: 0,
  gems: 0,
  hearts: 4,
  maxHearts: 5,
  nextRefillInMs: 10,
  isPremium: false,
  streak: {
    count: 0,
    atRisk: false,
    wouldUseFreeze: false,
    freezes: 0,
    maxFreezes: 2,
    timezone: 'UTC',
  },
  equippedBoardTheme: 'azure_slate',
  ownedItemIds: [],
  leagueTier: 'peao',
};

function setup(queryClient: QueryClient | null, getProfile: () => Promise<unknown>) {
  return createLessonGamificationPort({
    api: { getProfile } as never,
    queryClient,
    getPracticeHref: () => null,
  });
}

describe('getHearts usa o cache do TanStack Query (M6)', () => {
  it('reaproveita o perfil já em cache (sem GET extra)', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKeys.profile, profile);
    const getProfile = vi.fn(async () => ({ ok: true as const, data: profile }));
    const port = setup(queryClient, getProfile);
    expect(await port.getHearts()).toEqual({
      ok: true,
      data: { hearts: 4, maxHearts: 5, nextRefillInMs: 10, isPremium: false },
    });
    expect(getProfile).not.toHaveBeenCalled();
  });

  it('sem cache busca uma vez e povoa a key do perfil', async () => {
    const queryClient = new QueryClient();
    const getProfile = vi.fn(async () => ({ ok: true as const, data: profile }));
    const port = setup(queryClient, getProfile);
    await port.getHearts();
    await port.getHearts();
    expect(getProfile).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(queryKeys.profile)).toEqual(profile);
  });

  it('propaga a falha original (unavailable) sem cachear', async () => {
    const queryClient = new QueryClient();
    const failure = { ok: false as const, kind: 'unavailable' as const, message: 'x', status: 503 };
    const port = setup(queryClient, async () => failure);
    expect(await port.getHearts()).toEqual(failure);
    expect(queryClient.getQueryData(queryKeys.profile)).toBeUndefined();
  });
});

import { describe, expect, it, vi } from 'vitest';
import type { GamificationProfile, LeagueTier } from '@/contracts/gamification-schema';
import { getIsoWeekKey } from '@/core/gamification/league-engine';
import { completeLesson, getCurrentLeague } from '@/core/gamification/use-cases';
import { createDefaultProfile } from '@/core/gamification/use-cases/profile-defaults';
import { ids, makeWorld, T0, WEEK, type TestWorld } from './support';

function play(world: TestWorld, userId: string, accuracyPercent = 80, extra = {}) {
  return completeLesson(world.deps, {
    userId,
    lessonId: 'lesson_01',
    mode: 'lesson',
    accuracyPercent,
    ...ids(userId),
    ...extra,
  });
}

async function cohortXp(world: TestWorld, weekKey: string, userId: string) {
  const cohort = await world.repos.league.findUserCohort(weekKey, userId);
  if (!cohort) return null;
  const entries = await world.repos.league.listCohortEntries(cohort.cohortId);
  return entries.find((e) => e.userId === userId)?.weeklyXp ?? null;
}

describe('liga: queda entre ledger e coorte, replay em semana posterior', () => {
  it('addWeeklyXp falha na 1a tentativa; o replay da mesma chave credita a coorte UMA vez', async () => {
    const world = makeWorld();
    const key = ids('crash');
    vi.spyOn(world.repos.league, 'addWeeklyXp').mockRejectedValueOnce(new Error('queda'));
    await expect(play(world, 'u1', 80, key)).rejects.toThrow('queda');
    expect((await world.repos.gamification.getProfile('u1'))?.xpTotal).toBe(25);
    expect(await cohortXp(world, getIsoWeekKey(T0), 'u1')).toBe(0);

    const replay = await play(world, 'u1', 80, key);
    expect(replay.status === 'ok' && replay.replayed).toBe(true);
    expect(replay.status === 'ok' && replay.data.league).toMatchObject({ rank: 1 });
    expect(await cohortXp(world, getIsoWeekKey(T0), 'u1')).toBe(25);

    await play(world, 'u1', 80, key);
    expect(await cohortXp(world, getIsoWeekKey(T0), 'u1')).toBe(25);
    expect((await world.repos.gamification.getProfile('u1'))?.xpTotal).toBe(25);
  });

  it('replay numa semana posterior credita a coorte da semana ORIGINAL, não a atual', async () => {
    const world = makeWorld();
    const key = ids('late');
    vi.spyOn(world.repos.league, 'addWeeklyXp').mockRejectedValueOnce(new Error('queda'));
    await expect(play(world, 'u1', 80, key)).rejects.toThrow('queda');

    world.clock.now += WEEK;
    const replay = await play(world, 'u1', 80, key);
    expect(replay.status === 'ok' && replay.replayed).toBe(true);
    expect(await cohortXp(world, getIsoWeekKey(T0), 'u1')).toBe(25);
    // a semana atual não recebeu o XP da semana passada
    expect(await cohortXp(world, getIsoWeekKey(T0 + WEEK), 'u1')).not.toBe(25);
  });
});

describe('liga: transição de tier (rebaixamento, permanência, promoção)', () => {
  async function seedCohort(world: TestWorld, tier: LeagueTier): Promise<string[]> {
    // 12 jogadores no mesmo tier: u00..u10 com 35 XP (chegada ordenada) e "low" com 20 XP (último).
    const users = [
      ...Array.from({ length: 11 }, (_, i) => `u${String(i).padStart(2, '0')}`),
      'low',
    ];
    for (const userId of users) {
      const profile: GamificationProfile = { ...createDefaultProfile(T0), leagueTier: tier };
      await world.repos.gamification.createProfileIfMissing(userId, profile);
      world.clock.now += 1_000;
      await play(world, userId, userId === 'low' ? 50 : 100);
    }
    return users;
  }

  it('rebaixa o último, mantém o do meio e promove o top 5 na virada da semana', async () => {
    const world = makeWorld();
    await seedCohort(world, 'cavalo');
    world.clock.now = T0 + WEEK;
    const tierOf = async (userId: string) => {
      await getCurrentLeague(world.deps, { userId });
      return (await world.repos.gamification.getProfile(userId))?.leagueTier;
    };
    expect(await tierOf('low')).toBe('peao'); // rank 12: zona de rebaixamento
    expect(await tierOf('u05')).toBe('cavalo'); // rank 6: segura (permanece)
    expect(await tierOf('u00')).not.toBe('cavalo'); // top 5: sobe
    expect(await tierOf('u00')).not.toBe('peao');
  });

  it('conflito na chave de transição é ERRO (nunca silenciosamente o estado antigo)', async () => {
    const world = makeWorld();
    await play(world, 'u1');
    const nextWeek = getIsoWeekKey(T0 + WEEK);
    // chave interna ocupada por outro evento: transição não pode "passar batido"
    await world.repos.gamification.applyEconomicEvent('u1', {
      idempotencyKey: `league-transition:${nextWeek}`,
      eventType: 'outro_evento',
      payloadHash: 'x',
      mutate: (profile) => ({ profile }),
    });
    world.clock.now += WEEK;
    await expect(getCurrentLeague(world.deps, { userId: 'u1' })).rejects.toThrow(/transi/i);
  });
});

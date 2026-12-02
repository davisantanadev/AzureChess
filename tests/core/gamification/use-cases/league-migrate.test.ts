import { describe, expect, it } from 'vitest';
import { COHORT_MAX_SIZE } from '@/contracts/gamification-schema';
import {
  completeLesson,
  getCurrentLeague,
  importLocalTrailSnapshot,
  migrateGuestProgress,
} from '@/core/gamification/use-cases';
import { ids, makeWorld } from './support';

const play = (world: ReturnType<typeof makeWorld>, userId: string, lessonId = 'lesson_01') =>
  completeLesson(world.deps, {
    userId,
    lessonId,
    mode: 'lesson',
    accuracyPercent: 80,
    ...ids(userId),
  });

describe('getCurrentLeague', () => {
  it('31 usuários: coortes de no máximo 30, ids alheios opacos e estáveis', async () => {
    const world = makeWorld();
    const users = Array.from({ length: 31 }, (_, i) => `user-secret-${String(i).padStart(2, '0')}`);
    for (const id of users) await play(world, id);

    const first = await getCurrentLeague(world.deps, { userId: users[0]! });
    const last = await getCurrentLeague(world.deps, { userId: users[30]! });
    expect(first.standings).toHaveLength(COHORT_MAX_SIZE);
    expect(last.standings).toHaveLength(1);
    expect(first.cohortId).not.toBe(last.cohortId);

    const json = JSON.stringify(first);
    for (const id of users.slice(1)) expect(json).not.toContain(id);
    expect(first.standings.filter((s) => s.isCurrentUser)).toHaveLength(1);
    const others = first.standings.filter((s) => !s.isCurrentUser);
    expect(others.every((s) => /^p_[0-9a-f]{14}$/.test(s.userId))).toBe(true);
    expect(others.every((s) => !s.displayName.includes('user-secret'))).toBe(true);

    const again = await getCurrentLeague(world.deps, { userId: users[0]! });
    expect(again.standings.map((s) => s.userId)).toEqual(first.standings.map((s) => s.userId));
    expect(first.endsAtMs).toBeGreaterThan(world.clock.now);
  });

  it('aloca o usuário sem XP e mostra zona coerente', async () => {
    const world = makeWorld();
    const view = await getCurrentLeague(world.deps, { userId: 'solo' });
    expect(view.standings).toEqual([
      expect.objectContaining({ userId: 'solo', rank: 1, weeklyXp: 0, isCurrentUser: true }),
    ]);
  });
});

describe('migrateGuestProgress', () => {
  async function seedGuest(world: ReturnType<typeof makeWorld>) {
    await play(world, 'guest', 'lesson_01');
    await play(world, 'guest', 'lesson_02');
    await world.repos.gamification.applyEconomicEvent('guest', {
      idempotencyKey: 'seed-guest-0001',
      eventType: 'test_seed',
      payloadHash: 'seed',
      mutate: (p) => ({
        profile: { ...p, streakFreezes: 2, gems: p.gems + 500 },
        ownedItemIds: ['board_theme_emerald'],
      }),
    });
  }

  it('une trilha, soma XP/gemas uma vez, maior streak, freezes com teto e itens; 2x não soma de novo', async () => {
    const world = makeWorld();
    await seedGuest(world);
    await play(world, 'conta', 'lesson_01');
    await play(world, 'conta', 'lesson_02'); // conta já tem lesson_02 e 1 dia de streak
    const guestBefore = (await world.repos.gamification.getProfile('guest'))!;
    const contaBefore = (await world.repos.gamification.getProfile('conta'))!;
    await world.repos.gamification.applyEconomicEvent('conta', {
      idempotencyKey: 'seed-conta-0001',
      eventType: 'test_seed',
      payloadHash: 'seed',
      mutate: (p) => ({ profile: { ...p, streakFreezes: 1, streakCount: 7 } }),
    });

    const first = await migrateGuestProgress(world.deps, {
      fromUserId: 'guest',
      toUserId: 'conta',
      kind: 'sign-up',
    });
    expect(first.status).toBe('ok');
    const merged = (await world.repos.gamification.getProfile('conta'))!;
    expect(merged.xpTotal).toBe(contaBefore.xpTotal + guestBefore.xpTotal);
    expect(merged.gems).toBe(contaBefore.gems + guestBefore.gems);
    expect(merged.streakCount).toBe(7);
    expect(merged.streakFreezes).toBe(2);
    expect(await world.repos.gamification.listOwnedItems('conta')).toEqual(['board_theme_emerald']);
    expect((await world.repos.trail.getSnapshot('conta')).completedLessonIds).toEqual([
      'lesson_01',
      'lesson_02',
    ]);

    const second = await migrateGuestProgress(world.deps, {
      fromUserId: 'guest',
      toUserId: 'conta',
      kind: 'sign-up',
    });
    expect(second.status === 'ok' && second.replayed).toBe(true);
    expect(await world.repos.gamification.getProfile('conta')).toEqual(merged);
  });

  it('sign-in (conta existente): migra SÓ a trilha, sem XP/gemas/itens/streak (anti-Sybil)', async () => {
    const world = makeWorld();
    await seedGuest(world);
    await play(world, 'conta', 'lesson_01');
    await world.repos.gamification.applyEconomicEvent('conta', {
      idempotencyKey: 'seed-conta-0002',
      eventType: 'test_seed',
      payloadHash: 'seed',
      mutate: (p) => ({ profile: { ...p, streakFreezes: 1, streakCount: 3 } }),
    });
    const before = (await world.repos.gamification.getProfile('conta'))!;

    const res = await migrateGuestProgress(world.deps, {
      fromUserId: 'guest',
      toUserId: 'conta',
      kind: 'sign-in',
    });
    expect(res).toMatchObject({
      status: 'ok',
      data: { migrated: true, xpMigrated: 0, gemsMigrated: 0 },
    });
    expect(await world.repos.gamification.getProfile('conta')).toEqual(before);
    expect(await world.repos.gamification.listOwnedItems('conta')).toEqual([]);
    expect((await world.repos.trail.getSnapshot('conta')).completedLessonIds).toEqual([
      'lesson_01',
      'lesson_02',
    ]);

    const again = await migrateGuestProgress(world.deps, {
      fromUserId: 'guest',
      toUserId: 'conta',
      kind: 'sign-in',
    });
    expect(again.status === 'ok' && again.replayed).toBe(true);
    expect(await world.repos.gamification.getProfile('conta')).toEqual(before);
  });

  it('sign-up (conta nova) migra trilha, XP, gemas, itens e streak', async () => {
    const world = makeWorld();
    await seedGuest(world);
    const guest = (await world.repos.gamification.getProfile('guest'))!;
    const res = await migrateGuestProgress(world.deps, {
      fromUserId: 'guest',
      toUserId: 'nova',
      kind: 'sign-up',
    });
    expect(res).toMatchObject({
      status: 'ok',
      data: { xpMigrated: guest.xpTotal, gemsMigrated: guest.gems },
    });
    const merged = (await world.repos.gamification.getProfile('nova'))!;
    expect(merged).toMatchObject({
      xpTotal: guest.xpTotal,
      gems: guest.gems,
      streakCount: guest.streakCount,
      streakFreezes: 2,
    });
    expect(await world.repos.gamification.listOwnedItems('nova')).toEqual(['board_theme_emerald']);
  });

  it('convidado sem perfil: nada a migrar e nenhum perfil criado para o destino', async () => {
    const world = makeWorld();
    const res = await migrateGuestProgress(world.deps, {
      fromUserId: 'ghost',
      toUserId: 'conta',
      kind: 'sign-up',
    });
    expect(res.status === 'ok' && res.data.migrated).toBe(false);
    expect(await world.repos.gamification.getProfile('conta')).toBeNull();
  });

  it('origem igual ao destino é rejeitada', async () => {
    const world = makeWorld();
    expect(
      await migrateGuestProgress(world.deps, { fromUserId: 'a', toUserId: 'a', kind: 'sign-up' })
    ).toMatchObject({ status: 'rejected', code: 'SAME_USER' });
  });

  it('snapshot local: validado, filtrado pelo catálogo, max de precisão e idempotente por hash', async () => {
    const world = makeWorld();
    await play(world, 'conta', 'lesson_01');
    const snapshot = {
      version: 1,
      completedLessonIds: ['lesson_01', 'lesson_03', 'inventada'],
      skippedUnitIds: ['unit_01', 'unit_fake'],
      lessonBestAccuracy: { lesson_01: 100, lesson_03: 70, inventada: 100 },
    };
    const first = await importLocalTrailSnapshot(world.deps, {
      userId: 'conta',
      snapshot,
      payloadHash: 'hash-local-1',
    });
    expect(first.status === 'ok' && first.data.completedLessonIds).toBe(2);
    const trail = await world.repos.trail.getSnapshot('conta');
    expect(trail.completedLessonIds).toEqual(['lesson_01', 'lesson_03']);
    expect(trail.skippedUnitIds).toEqual(['unit_01']);
    expect(trail.lessonBestAccuracy).toEqual({ lesson_01: 100, lesson_03: 70 });
    // o snapshot local não concede XP/gemas
    expect((await world.repos.gamification.getProfile('conta'))?.xpTotal).toBe(25);

    const second = await importLocalTrailSnapshot(world.deps, {
      userId: 'conta',
      snapshot,
      payloadHash: 'hash-local-1',
    });
    expect(second.status === 'ok' && second.replayed).toBe(true);
    expect(
      await importLocalTrailSnapshot(world.deps, {
        userId: 'conta',
        snapshot: { version: 2 },
        payloadHash: 'hash-local-2',
      })
    ).toMatchObject({ status: 'rejected', code: 'INVALID_SNAPSHOT' });
  });

  it('migrateGuestProgress com localSnapshot importa os dois, sem duplicar na reexecução', async () => {
    const world = makeWorld();
    await seedGuest(world);
    const input = {
      fromUserId: 'guest',
      toUserId: 'conta',
      kind: 'sign-up' as const,
      localSnapshot: {
        version: 1,
        completedLessonIds: ['lesson_05'],
        skippedUnitIds: [],
        lessonBestAccuracy: { lesson_05: 80 },
      },
      localPayloadHash: 'hash-xyz',
    };
    await migrateGuestProgress(world.deps, input);
    const afterFirst = await world.repos.gamification.getProfile('conta');
    const again = await migrateGuestProgress(world.deps, input);
    expect(again.status === 'ok' && again.replayed).toBe(true);
    expect(await world.repos.gamification.getProfile('conta')).toEqual(afterFirst);
    expect((await world.repos.trail.getSnapshot('conta')).completedLessonIds).toEqual([
      'lesson_01',
      'lesson_02',
      'lesson_05',
    ]);
  });
});

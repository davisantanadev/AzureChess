import { describe, expect, it } from 'vitest';
import {
  completeLesson,
  equip,
  getProfileView,
  purchase,
  recordMistake,
} from '@/core/gamification/use-cases';
import { HEART_REFILL_INTERVAL_MS } from '@/core/gamification/hearts-engine';
import { ids, makeWorld } from './support';

describe('recordMistake (RN03)', () => {
  it('consome 1 coração por erro e esgota em NO_HEARTS (chave não consumida)', async () => {
    const { deps, clock } = makeWorld();
    for (let expected = 4; expected >= 0; expected--) {
      const res = await recordMistake(deps, { userId: 'u1', ...ids('m') });
      expect(res.status === 'ok' && res.data.hearts).toBe(expected);
    }
    const key = ids('m');
    const none = await recordMistake(deps, { userId: 'u1', ...key });
    expect(none).toMatchObject({ status: 'rejected', code: 'NO_HEARTS' });
    // a rejeição não consome a chave: após a regeneração o mesmo pedido é aceito
    clock.now += HEART_REFILL_INTERVAL_MS;
    const retry = await recordMistake(deps, { userId: 'u1', ...key });
    expect(retry.status === 'ok' && retry.data.hearts).toBe(0);
  });

  it('mesma chave não consome o coração duas vezes', async () => {
    const { deps } = makeWorld();
    const key = ids('m');
    const a = await recordMistake(deps, { userId: 'u1', ...key });
    const b = await recordMistake(deps, { userId: 'u1', ...key });
    expect(b.status === 'ok' && b.replayed).toBe(true);
    expect(b.status === 'ok' && b.data).toEqual(a.status === 'ok' && a.data);
    expect(b.status === 'ok' && b.data.hearts).toBe(4);
  });
});

describe('purchase / equip', () => {
  async function rich(world: ReturnType<typeof makeWorld>) {
    // 20 lições primeiras ... basta ganhar gemas via placement + lições repetidas
    for (const id of ['lesson_01', 'lesson_02', 'lesson_03', 'lesson_04']) {
      await completeLesson(world.deps, {
        userId: 'u1',
        lessonId: id,
        mode: 'lesson',
        accuracyPercent: 90,
        ...ids('r'),
      });
    }
    await completeLesson(world.deps, {
      userId: 'u1',
      lessonId: 'placement_sec_02',
      mode: 'placement',
      sectionId: 'sec_02',
      accuracyPercent: 95,
      ...ids('r'),
    });
  }

  it('gemas insuficientes: rejeitado com código do motor', async () => {
    const { deps } = makeWorld();
    const res = await purchase(deps, { userId: 'u1', itemId: 'board_theme_emerald', ...ids('b') });
    expect(res).toMatchObject({ status: 'rejected', code: 'INSUFFICIENT_GEMS' });
  });

  it('compra tema e equipa; equipar tema não possuído é NOT_OWNED', async () => {
    const world = makeWorld();
    await rich(world); // 4*5 + 20 = 40 gemas: insuficiente para tema (300)
    const poor = await purchase(world.deps, {
      userId: 'u1',
      itemId: 'streak_freeze',
      ...ids('b'),
    });
    expect(poor).toMatchObject({ status: 'rejected', code: 'INSUFFICIENT_GEMS' });

    const profile = (await world.repos.gamification.getProfile('u1'))!;
    // injeta saldo via evento econômico de teste (a loja só gasta gemas existentes)
    await world.repos.gamification.applyEconomicEvent('u1', {
      idempotencyKey: 'seed-gems-0001',
      eventType: 'test_seed',
      payloadHash: 'seed',
      mutate: (p) => ({ profile: { ...p, gems: profile.gems + 1000 } }),
    });
    const bought = await purchase(world.deps, {
      userId: 'u1',
      itemId: 'board_theme_emerald',
      ...ids('b'),
    });
    expect(bought.status === 'ok' && bought.data.ownedItemIds).toEqual(['board_theme_emerald']);
    expect(bought.status === 'ok' && bought.data.gemsSpent).toBe(300);

    const again = await purchase(world.deps, {
      userId: 'u1',
      itemId: 'board_theme_emerald',
      ...ids('b'),
    });
    expect(again).toMatchObject({ status: 'rejected', code: 'ALREADY_OWNED' });

    const notOwned = await equip(world.deps, {
      userId: 'u1',
      themeId: 'board_theme_royal_night',
      ...ids('e'),
    });
    expect(notOwned).toMatchObject({ status: 'rejected', code: 'NOT_OWNED' });
    const ok = await equip(world.deps, {
      userId: 'u1',
      themeId: 'board_theme_emerald',
      ...ids('e'),
    });
    expect(ok.status === 'ok' && ok.data.equippedBoardTheme).toBe('board_theme_emerald');
  });
});

describe('getProfileView', () => {
  it('não grava: usuário sem perfil continua sem perfil', async () => {
    const { deps, repos } = makeWorld();
    const view = await getProfileView(deps, { userId: 'novo' });
    expect(view).toMatchObject({ hearts: 5, maxHearts: 5, gems: 0, xpTotal: 0 });
    expect(await repos.gamification.getProfile('novo')).toBeNull();
  });

  it('regenera corações e zera ofensiva quebrada sem gravar', async () => {
    const { deps, repos, clock } = makeWorld();
    await recordMistake(deps, { userId: 'u1', ...ids('m') });
    await recordMistake(deps, { userId: 'u1', ...ids('m') });
    await completeLesson(deps, {
      userId: 'u1',
      lessonId: 'lesson_01',
      mode: 'lesson',
      accuracyPercent: 80,
      ...ids('c'),
    });
    const stored = await repos.gamification.getProfile('u1');
    clock.now += HEART_REFILL_INTERVAL_MS * 2 + 1000;
    const view = await getProfileView(deps, { userId: 'u1' });
    expect(view.hearts).toBe(5);
    expect(view.streak.count).toBe(1);
    expect(await repos.gamification.getProfile('u1')).toEqual(stored);
    clock.now += 5 * 86_400_000;
    expect((await getProfileView(deps, { userId: 'u1' })).streak.count).toBe(0);
  });
});

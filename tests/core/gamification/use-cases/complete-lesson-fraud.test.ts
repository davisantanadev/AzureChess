import { describe, expect, it, vi } from 'vitest';
import { LessonCompletionRewardSchema } from '@/contracts/gamification-schema';
import { getIsoWeekKey } from '@/core/gamification/league-engine';
import { completeLesson, recordMistake } from '@/core/gamification/use-cases';
import { DAY, ids, makeWorld, T0, type TestWorld } from './support';

/** Regressões de fraude (revisão de segurança): cada teste reproduz um ataque e falhava antes do conserto. */

const ALL_LESSONS = Array.from(
  { length: 12 },
  (_, i) => `lesson_${String(i + 1).padStart(2, '0')}`
);

function play(world: TestWorld, lessonId: string, overrides: Record<string, unknown> = {}) {
  return completeLesson(world.deps, {
    userId: 'u1',
    lessonId,
    mode: 'lesson',
    accuracyPercent: 80,
    ...ids(),
    ...overrides,
  });
}

async function completeAll(world: TestWorld, count = 12) {
  for (const lessonId of ALL_LESSONS.slice(0, count)) {
    const res = await play(world, lessonId);
    expect(res.status).toBe('ok');
  }
}

describe('RN07 no servidor: lição bloqueada', () => {
  it('recusa lição bloqueada com LESSON_LOCKED e não grava nada', async () => {
    const world = makeWorld();
    const res = await play(world, 'lesson_05');
    expect(res).toMatchObject({ status: 'rejected', code: 'LESSON_LOCKED' });
    expect((await world.repos.trail.getSnapshot('u1')).completedLessonIds).toEqual([]);
    expect((await world.repos.gamification.getProfile('u1'))?.gems ?? 0).toBe(0);
  });

  it('libera a próxima lição só depois de concluir a anterior', async () => {
    const world = makeWorld();
    expect(await play(world, 'lesson_02')).toMatchObject({ code: 'LESSON_LOCKED' });
    expect((await play(world, 'lesson_01')).status).toBe('ok');
    expect((await play(world, 'lesson_02')).status).toBe('ok');
  });

  it('placement continua permitido com seções anteriores incompletas e libera lição pulada', async () => {
    const world = makeWorld();
    const placed = await completeLesson(world.deps, {
      userId: 'u1',
      lessonId: 'placement_sec_02',
      mode: 'placement',
      sectionId: 'sec_02',
      accuracyPercent: 95,
      ...ids(),
    });
    expect(placed.status).toBe('ok');
    expect((await play(world, 'lesson_07')).status).toBe('ok');
  });
});

describe('teto de prática: 1x por lição por dia local e 100 XP/dia', () => {
  it('ataque: repetir a mesma lição com chaves novas rende prática só 1x no dia', async () => {
    const world = makeWorld();
    await play(world, 'lesson_01');
    const xp: number[] = [];
    for (let i = 0; i < 20; i++) {
      const res = await play(world, 'lesson_01');
      expect(res.status).toBe('ok');
      xp.push(res.status === 'ok' ? res.data.xpAwarded : -1);
    }
    expect(xp[0]).toBe(10);
    expect(xp.slice(1).every((v) => v === 0)).toBe(true);
    expect((await world.repos.gamification.getProfile('u1'))?.xpTotal).toBe(25 + 10);
  });

  it('no dia seguinte (fuso do perfil) a prática volta a render', async () => {
    const world = makeWorld();
    await play(world, 'lesson_01');
    await play(world, 'lesson_01');
    world.clock.now += DAY;
    const next = await play(world, 'lesson_01');
    expect(next.status === 'ok' && next.data.xpAwarded).toBe(10);
  });

  it('ataque: lições diferentes no mesmo dia somam no máximo 100 XP de prática', async () => {
    const world = makeWorld();
    await completeAll(world);
    const before = (await world.repos.gamification.getProfile('u1'))!.xpTotal;
    let practiceXp = 0;
    for (const lessonId of ALL_LESSONS) {
      const res = await play(world, lessonId);
      practiceXp += res.status === 'ok' ? res.data.xpAwarded : 0;
    }
    expect(practiceXp).toBe(100);
    expect((await world.repos.gamification.getProfile('u1'))!.xpTotal).toBe(before + 100);
  });

  it('replay da mesma chave de prática devolve o mesmo corpo e não consome outra cota', async () => {
    const world = makeWorld();
    await play(world, 'lesson_01');
    const key = ids('p');
    const first = await play(world, 'lesson_01', key);
    const again = await play(world, 'lesson_01', key);
    expect(first.status === 'ok' && first.data.xpAwarded).toBe(10);
    expect(again.status === 'ok' && again.replayed).toBe(true);
    expect(again.status === 'ok' && again.data).toEqual(first.status === 'ok' && first.data);
    expect((await world.repos.gamification.getProfile('u1'))?.xpTotal).toBe(25 + 10);
  });
});

describe('corações de prática vêm da conclusão (substitui o endpoint farmável)', () => {
  it('prática com XP concede +1 coração; primeira conclusão e teto não concedem', async () => {
    const world = makeWorld();
    const first = await play(world, 'lesson_01');
    expect(first.status === 'ok' && first.data.heartsAwarded).toBe(0);
    await recordMistake(world.deps, { userId: 'u1', ...ids('m') });
    await recordMistake(world.deps, { userId: 'u1', ...ids('m') });
    expect((await world.repos.gamification.getProfile('u1'))?.hearts).toBe(3);

    const practice = await play(world, 'lesson_01');
    expect(practice.status === 'ok' && practice.data).toMatchObject({
      xpAwarded: 10,
      heartsAwarded: 1,
    });
    expect((await world.repos.gamification.getProfile('u1'))?.hearts).toBe(4);

    const capped = await play(world, 'lesson_01');
    expect(capped.status === 'ok' && capped.data).toMatchObject({ xpAwarded: 0, heartsAwarded: 0 });
    expect((await world.repos.gamification.getProfile('u1'))?.hearts).toBe(4);
  });

  it('corações cheios: heartsAwarded 0 e o resultado valida no schema Zod', async () => {
    const world = makeWorld();
    await play(world, 'lesson_01');
    const practice = await play(world, 'lesson_01');
    expect(practice.status === 'ok' && practice.data.heartsAwarded).toBe(0);
    if (practice.status === 'ok') {
      expect(LessonCompletionRewardSchema.safeParse(practice.data).success).toBe(true);
    }
  });

  it('o caso de uso practiceRefill avulso não existe mais', async () => {
    const useCases = await import('@/core/gamification/use-cases');
    expect('practiceRefill' in useCases).toBe(false);
  });
});

describe('prêmio de nivelamento: uma vez no total por usuário', () => {
  const placement = (world: TestWorld, accuracyPercent: number) =>
    completeLesson(world.deps, {
      userId: 'u1',
      lessonId: 'placement_sec_02',
      mode: 'placement',
      sectionId: 'sec_02',
      accuracyPercent,
      ...ids(),
    });

  it('reprovar não gasta o prêmio; aprovar paga uma vez; novas aprovações valem 0', async () => {
    const world = makeWorld();
    const failed = await placement(world, 40);
    expect(failed.status === 'ok' && failed.data).toMatchObject({ xpAwarded: 0, gemsAwarded: 0 });
    const paid = await placement(world, 90);
    expect(paid.status === 'ok' && paid.data).toMatchObject({ xpAwarded: 50, gemsAwarded: 20 });
    const again = await placement(world, 100);
    expect(again.status === 'ok' && again.data).toMatchObject({ xpAwarded: 0, gemsAwarded: 0 });
    const profile = await world.repos.gamification.getProfile('u1');
    expect(profile).toMatchObject({ xpTotal: 50, gems: 20 });
  });

  it('o prêmio não depende do estado da trilha: trilha com unidades já puladas ainda paga 1x', async () => {
    const world = makeWorld();
    await world.repos.trail.mergeSnapshot('u1', {
      version: 1,
      completedLessonIds: [],
      skippedUnitIds: ['unit_01'],
      lessonBestAccuracy: {},
    });
    const first = await placement(world, 90);
    const second = await placement(world, 90);
    expect(first.status === 'ok' && first.data.xpAwarded).toBe(50);
    expect(second.status === 'ok' && second.data.xpAwarded).toBe(0);
  });
});

describe('sessão sem XP não entra na liga', () => {
  it('placement reprovado: sem coorte, sem addWeeklyXp e sem reward.league', async () => {
    const world = makeWorld();
    const spy = vi.spyOn(world.repos.league, 'addWeeklyXp');
    const res = await completeLesson(world.deps, {
      userId: 'u1',
      lessonId: 'placement_sec_02',
      mode: 'placement',
      sectionId: 'sec_02',
      accuracyPercent: 10,
      ...ids(),
    });
    expect(res.status === 'ok' && res.data.league).toBeUndefined();
    expect(spy).not.toHaveBeenCalled();
    expect(await world.repos.league.findUserCohort(getIsoWeekKey(T0), 'u1')).toBeNull();
    expect((await world.repos.gamification.getProfile('u1'))?.leagueWeekKey).toBeNull();
  });

  it('prática além do teto: sem addWeeklyXp e sem reward.league', async () => {
    const world = makeWorld();
    await play(world, 'lesson_01');
    await play(world, 'lesson_01');
    const spy = vi.spyOn(world.repos.league, 'addWeeklyXp');
    const capped = await play(world, 'lesson_01');
    expect(capped.status === 'ok' && capped.data.xpAwarded).toBe(0);
    expect(capped.status === 'ok' && capped.data.league).toBeUndefined();
    expect(spy).not.toHaveBeenCalled();
  });

  it('passed=false também não aloca na liga', async () => {
    const world = makeWorld();
    const res = await play(world, 'lesson_01', { passed: false });
    expect(res.status === 'ok' && res.data.league).toBeUndefined();
    expect(await world.repos.league.findUserCohort(getIsoWeekKey(T0), 'u1')).toBeNull();
  });
});

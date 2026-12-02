import { describe, expect, it } from 'vitest';
import { completeLesson } from '@/core/gamification/use-cases';
import { getIsoWeekKey } from '@/core/gamification/league-engine';
import { DAY, ids, makeWorld, T0, WEEK } from './support';

describe('completeLesson (RN05/RN06 + liga)', () => {
  it('primeira conclusão: XP/gemas, ofensiva iniciada, trilha e posição na liga', async () => {
    const { deps, repos } = makeWorld();
    const res = await completeLesson(deps, {
      userId: 'u1',
      lessonId: 'lesson_01',
      mode: 'lesson',
      accuracyPercent: 100,
      ...ids(),
    });
    expect(res.status).toBe('ok');
    if (res.status !== 'ok') return;
    expect(res.replayed).toBe(false);
    expect(res.data.xpAwarded).toBe(35);
    expect(res.data.gemsAwarded).toBe(5);
    expect(res.data.streak).toEqual({
      count: 1,
      extended: true,
      freezeConsumed: false,
      broken: false,
    });
    expect(res.data.league).toEqual({
      weekKey: getIsoWeekKey(T0),
      tier: 'peao',
      rank: 1,
      zone: 'promotion',
    });
    const profile = await repos.gamification.getProfile('u1');
    expect(profile?.xpTotal).toBe(35);
    expect(profile?.leagueWeekKey).toBe(getIsoWeekKey(T0));
    const trail = await repos.trail.getSnapshot('u1');
    expect(trail.completedLessonIds).toEqual(['lesson_01']);
    expect(trail.lessonBestAccuracy).toEqual({ lesson_01: 100 });
  });

  it('repetir a lição vale só XP de prática e mantém o máximo de precisão', async () => {
    const { deps, repos } = makeWorld();
    const base = { userId: 'u1', lessonId: 'lesson_01', mode: 'lesson' as const };
    await completeLesson(deps, { ...base, accuracyPercent: 90, ...ids() });
    const again = await completeLesson(deps, { ...base, accuracyPercent: 60, ...ids() });
    expect(again.status === 'ok' && again.data.xpAwarded).toBe(10);
    expect(again.status === 'ok' && again.data.gemsAwarded).toBe(0);
    expect((await repos.trail.getSnapshot('u1')).lessonBestAccuracy.lesson_01).toBe(90);
  });

  it('mesma chave duas vezes: mesmo corpo, XP e liga somados UMA vez', async () => {
    const { deps, repos } = makeWorld();
    const input = {
      userId: 'u1',
      lessonId: 'lesson_01',
      mode: 'lesson' as const,
      accuracyPercent: 80,
      idempotencyKey: 'same-key-0001',
      payloadHash: 'h1',
    };
    const first = await completeLesson(deps, input);
    const second = await completeLesson(deps, input);
    expect(first.status).toBe('ok');
    expect(second.status === 'ok' && second.replayed).toBe(true);
    expect(second.status === 'ok' && second.data).toEqual(first.status === 'ok' && first.data);
    expect((await repos.gamification.getProfile('u1'))?.xpTotal).toBe(25);
    const cohort = await repos.league.findUserCohort(getIsoWeekKey(T0), 'u1');
    const entries = await repos.league.listCohortEntries(cohort!.cohortId);
    expect(entries.find((e) => e.userId === 'u1')?.weeklyXp).toBe(25);
  });

  it('reuso da chave com payloadHash diferente é conflito e nada muda', async () => {
    const { deps, repos } = makeWorld();
    const base = {
      userId: 'u1',
      lessonId: 'lesson_01',
      mode: 'lesson' as const,
      accuracyPercent: 80,
      idempotencyKey: 'same-key-0002',
    };
    await completeLesson(deps, { ...base, payloadHash: 'a' });
    const conflict = await completeLesson(deps, { ...base, accuracyPercent: 50, payloadHash: 'b' });
    expect(conflict.status).toBe('conflict');
    expect((await repos.gamification.getProfile('u1'))?.xpTotal).toBe(25);
  });

  it('lição inexistente ou seção divergente é rejeitada sem gravar', async () => {
    const { deps, repos } = makeWorld();
    const base = { userId: 'u1', mode: 'lesson' as const, accuracyPercent: 80 };
    const unknown = await completeLesson(deps, { ...base, lessonId: 'nao_existe', ...ids() });
    expect(unknown).toMatchObject({ status: 'rejected', code: 'UNKNOWN_LESSON' });
    const mismatch = await completeLesson(deps, {
      ...base,
      lessonId: 'lesson_01',
      sectionId: 'sec_02',
      ...ids(),
    });
    expect(mismatch).toMatchObject({ status: 'rejected', code: 'SECTION_MISMATCH' });
    expect(await repos.gamification.getProfile('u1')).toBeNull();
  });

  it('passed=false não paga nem conclui a lição', async () => {
    const { deps, repos } = makeWorld();
    const res = await completeLesson(deps, {
      userId: 'u1',
      lessonId: 'lesson_01',
      mode: 'lesson',
      accuracyPercent: 30,
      passed: false,
      ...ids(),
    });
    expect(res.status === 'ok' && res.data.xpAwarded).toBe(0);
    expect((await repos.trail.getSnapshot('u1')).completedLessonIds).toEqual([]);
  });

  it('ofensiva: dia seguinte soma, ausência longa quebra (fuso do perfil)', async () => {
    const { deps, clock } = makeWorld();
    const play = (n: string) =>
      completeLesson(deps, {
        userId: 'u1',
        lessonId: 'lesson_01',
        mode: 'lesson',
        accuracyPercent: 80,
        ...ids(n),
      });
    await play('d0');
    clock.now += DAY;
    const next = await play('d1');
    expect(next.status === 'ok' && next.data.streak.count).toBe(2);
    clock.now += 4 * DAY;
    const broken = await play('d5');
    expect(broken.status === 'ok' && broken.data.streak).toMatchObject({ count: 1, broken: true });
  });

  it('placement aprovado pula unidades anteriores, paga uma vez e ignora `passed` do cliente', async () => {
    const { deps, repos } = makeWorld();
    const base = {
      userId: 'u1',
      lessonId: 'placement_sec_02',
      mode: 'placement' as const,
      sectionId: 'sec_02',
    };
    const failed = await completeLesson(deps, {
      ...base,
      accuracyPercent: 50,
      passed: true,
      ...ids(),
    });
    expect(failed.status === 'ok' && failed.data.xpAwarded).toBe(0);
    expect((await repos.trail.getSnapshot('u1')).skippedUnitIds).toEqual([]);

    const passed = await completeLesson(deps, { ...base, accuracyPercent: 90, ...ids() });
    expect(passed.status === 'ok' && passed.data).toMatchObject({ xpAwarded: 50, gemsAwarded: 20 });
    expect((await repos.trail.getSnapshot('u1')).skippedUnitIds).toEqual([
      'unit_01',
      'unit_02',
      'unit_03',
    ]);

    const farm = await completeLesson(deps, { ...base, accuracyPercent: 100, ...ids() });
    expect(farm.status === 'ok' && farm.data.xpAwarded).toBe(0);
  });

  it('placement exige seção com placement_test e test_id correto', async () => {
    const { deps } = makeWorld();
    const base = { userId: 'u1', mode: 'placement' as const, accuracyPercent: 90 };
    expect(
      await completeLesson(deps, { ...base, lessonId: 'x', sectionId: 'sec_01', ...ids() })
    ).toMatchObject({ status: 'rejected', code: 'UNKNOWN_PLACEMENT' });
    expect(await completeLesson(deps, { ...base, lessonId: 'x', ...ids() })).toMatchObject({
      status: 'rejected',
      code: 'UNKNOWN_PLACEMENT',
    });
    expect(
      await completeLesson(deps, { ...base, lessonId: 'lesson_01', sectionId: 'sec_02', ...ids() })
    ).toMatchObject({ status: 'rejected', code: 'UNKNOWN_LESSON' });
  });

  it('liga: transição de tier na virada da semana (top 5 sobe) grava tier e semana', async () => {
    const { deps, repos, clock } = makeWorld();
    const play = (userId: string, n: string) =>
      completeLesson(deps, {
        userId,
        lessonId: 'lesson_01',
        mode: 'lesson',
        accuracyPercent: 80,
        ...ids(n),
      });
    await play('u1', 'w1');
    clock.now += WEEK;
    const res = await play('u1', 'w2');
    expect(res.status === 'ok' && res.data.league).toMatchObject({
      weekKey: getIsoWeekKey(T0 + WEEK),
      tier: 'cavalo',
    });
    const profile = await repos.gamification.getProfile('u1');
    expect(profile).toMatchObject({
      leagueTier: 'cavalo',
      leagueWeekKey: getIsoWeekKey(T0 + WEEK),
    });
  });

  it('liga: lacuna de mais de uma semana mantém o tier', async () => {
    const { deps, repos, clock } = makeWorld();
    const play = (n: string) =>
      completeLesson(deps, {
        userId: 'u1',
        lessonId: 'lesson_01',
        mode: 'lesson',
        accuracyPercent: 80,
        ...ids(n),
      });
    await play('g1');
    clock.now += 3 * WEEK;
    await play('g2');
    expect((await repos.gamification.getProfile('u1'))?.leagueTier).toBe('peao');
  });
});

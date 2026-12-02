import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAppServices, onGuestLinked } from '@/app/_server/container';
import { completeLesson } from '@/core/gamification/use-cases';

describe('container (sem DATABASE_URL: repositórios em memória)', () => {
  beforeEach(() => {
    vi.stubEnv('DATABASE_URL', '');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('getAppServices é singleton, com relógio real e catálogo da trilha', () => {
    const a = getAppServices();
    expect(getAppServices()).toBe(a);
    expect(Math.abs(a.clock.nowMs() - Date.now())).toBeLessThan(5_000);
    expect(a.catalog.length).toBeGreaterThan(0);
  });

  it('onGuestLinked migra o progresso do convidado uma única vez', async () => {
    const services = getAppServices();
    await completeLesson(services, {
      userId: 'guest-container-1',
      lessonId: 'lesson_01',
      mode: 'lesson',
      accuracyPercent: 100,
      idempotencyKey: 'container-key-1',
      payloadHash: 'h',
    });
    await onGuestLinked({
      fromUserId: 'guest-container-1',
      toUserId: 'conta-container-1',
      kind: 'sign-up',
    });
    await onGuestLinked({
      fromUserId: 'guest-container-1',
      toUserId: 'conta-container-1',
      kind: 'sign-up',
    });
    const profile = await services.gamification.getProfile('conta-container-1');
    expect(profile?.xpTotal).toBe(35);
    expect((await services.trail.getSnapshot('conta-container-1')).completedLessonIds).toEqual([
      'lesson_01',
    ]);
  });

  it('onGuestLinked com origem igual ao destino é no-op', async () => {
    await expect(
      onGuestLinked({ fromUserId: 'x', toUserId: 'x', kind: 'sign-up' })
    ).resolves.toBeUndefined();
  });
});

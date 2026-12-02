import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const captured = vi.hoisted(() => ({ props: null as Record<string, unknown> | null }));
vi.mock('@/features/lesson-player/lesson-player', () => ({
  LessonPlayer: (props: Record<string, unknown>) => {
    captured.props = props;
    return <div data-testid="player" />;
  },
}));
vi.mock('@/adapters/auth/auth-client', () => ({ authClient: {} }));
vi.mock('@/shared/design-system/gamification-hud', () => ({ GamificationHud: () => null }));

import { getTrailProgressPort, resetTrailProgressPortForTests } from '@/app/_client/trail-progress';
import { LessonPlayerRoot } from '@/app/aprender/_components/lesson-player-root';

describe('LessonPlayerRoot', () => {
  afterEach(() => {
    cleanup();
    resetTrailProgressPortForTests();
    window.localStorage.clear();
  });

  it('injeta gamification, createIdempotencyKey, hud e practiceHref da trilha local', () => {
    getTrailProgressPort().save({
      version: 1,
      completedLessonIds: ['lesson_01'],
      skippedUnitIds: [],
      lessonBestAccuracy: { lesson_01: 100 },
    });
    render(<LessonPlayerRoot data={{ activityId: 'lesson_02' } as never} />);
    const props = captured.props as {
      gamification: { practiceHref: string | null; getHearts: unknown };
      createIdempotencyKey: () => string;
      hud: unknown;
    };
    expect(typeof props.gamification.getHearts).toBe('function');
    expect(props.gamification.practiceHref).toBe('/aprender/licao/lesson_01');
    expect(props.createIdempotencyKey()).toMatch(/^[A-Za-z0-9_:-]{8,128}$/);
    expect(props.createIdempotencyKey()).not.toBe(props.createIdempotencyKey());
    expect(props.hud).toBeTruthy();
  });
});

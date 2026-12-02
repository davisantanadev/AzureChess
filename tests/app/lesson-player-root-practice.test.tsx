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

const snapshot = {
  version: 1 as const,
  completedLessonIds: ['lesson_01'],
  skippedUnitIds: [],
  lessonBestAccuracy: { lesson_01: 100 },
};

describe('LessonPlayerRoot practiceMode (RN04)', () => {
  afterEach(() => {
    cleanup();
    resetTrailProgressPortForTests();
    window.localStorage.clear();
  });

  it('lição já concluída abre como prática', () => {
    getTrailProgressPort().save(snapshot);
    render(<LessonPlayerRoot data={{ mode: 'lesson', activityId: 'lesson_01' } as never} />);
    expect(captured.props?.practiceMode).toBe(true);
  });

  it('lição nova não é prática', () => {
    getTrailProgressPort().save(snapshot);
    render(<LessonPlayerRoot data={{ mode: 'lesson', activityId: 'lesson_02' } as never} />);
    expect(captured.props?.practiceMode).toBe(false);
  });

  it('nivelamento nunca é prática, mesmo com id coincidente', () => {
    getTrailProgressPort().save(snapshot);
    render(<LessonPlayerRoot data={{ mode: 'placement', activityId: 'lesson_01' } as never} />);
    expect(captured.props?.practiceMode).toBe(false);
  });
});

describe('LessonPlayerRoot HUD compacto', () => {
  it('o hud do player usa density="compact"', () => {
    render(<LessonPlayerRoot data={{ mode: 'lesson', activityId: 'lesson_02' } as never} />);
    const hud = captured.props?.hud as { props: { density?: string } };
    expect(hud.props.density).toBe('compact');
  });
});

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/features/lesson-player/lesson-player', () => ({
  LessonPlayer: (props: { activityId: string; mode: string; progressPort: unknown }) => (
    <div
      data-testid="player"
      data-mode={props.mode}
      data-has-progress={String(Boolean(props.progressPort))}
    >
      {props.activityId}
    </div>
  ),
}));

const notFoundMock = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  })
);
vi.mock('next/navigation', () => ({ notFound: notFoundMock }));

import LessonPage, {
  generateMetadata,
  generateStaticParams,
} from '@/app/aprender/licao/[lessonId]/page';
import PlacementPage, {
  generateStaticParams as placementParams,
} from '@/app/aprender/nivelamento/[sectionId]/page';

describe('rotas do player', () => {
  afterEach(cleanup);

  it('renderiza a lição e gera metadata/params', async () => {
    render(await LessonPage({ params: Promise.resolve({ lessonId: 'lesson_01' }) }));
    expect(screen.getByTestId('player')).toHaveAttribute('data-mode', 'lesson');
    expect(screen.getByTestId('player')).toHaveAttribute('data-has-progress', 'true');
    const meta = await generateMetadata({ params: Promise.resolve({ lessonId: 'lesson_01' }) });
    expect(String(meta.title)).toMatch(/ · AzureChess$/);
    expect(generateStaticParams()).toHaveLength(12);
  });

  it('chama notFound para lição inexistente', async () => {
    await expect(LessonPage({ params: Promise.resolve({ lessonId: 'x' }) })).rejects.toThrow(
      'NEXT_NOT_FOUND'
    );
  });

  it('renderiza o nivelamento da sec_02 e dá 404 na sec_01', async () => {
    render(await PlacementPage({ params: Promise.resolve({ sectionId: 'sec_02' }) }));
    expect(screen.getByTestId('player')).toHaveAttribute('data-mode', 'placement');
    await expect(
      PlacementPage({ params: Promise.resolve({ sectionId: 'sec_01' }) })
    ).rejects.toThrow('NEXT_NOT_FOUND');
    expect(placementParams()).toEqual([{ sectionId: 'sec_02' }]);
  });
});

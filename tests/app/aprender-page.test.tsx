import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ usePathname: () => '/aprender' }));
vi.mock('@/features/trail/trail-view', () => ({
  TrailView: (props: { sections: { section_id: string }[]; progressPort: unknown }) => (
    <div data-testid="trail" data-has-progress={String(Boolean(props.progressPort))}>
      {props.sections.map((s) => s.section_id).join(',')}
    </div>
  ),
}));

import AprenderPage, { metadata } from '@/app/aprender/page';

describe('rota /aprender', () => {
  afterEach(cleanup);

  it('renderiza nav, um h1 e a trilha com as 2 seções em ordem', () => {
    render(<AprenderPage />);
    expect(String(metadata.title)).toBe('Aprender · AzureChess');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Aprender');
    expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Aprender' })).toHaveAttribute('aria-current', 'page');
    const trail = screen.getByTestId('trail');
    expect(trail).toHaveAttribute('data-has-progress', 'true');
    expect(trail).toHaveTextContent('sec_01,sec_02');
  });
});

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const pathnameMock = vi.hoisted(() => vi.fn<() => string | null>(() => '/'));
vi.mock('next/navigation', () => ({ usePathname: pathnameMock }));

import { AppNav } from '@/shared/design-system/app-nav';

describe('AppNav', () => {
  afterEach(cleanup);

  it('expõe os 5 links na navegação principal', () => {
    render(<AppNav />);
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Aprender' })).toHaveAttribute('href', '/aprender');
    expect(screen.getByRole('link', { name: 'Bancada FEN' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Ligas' })).toHaveAttribute('href', '/ligas');
    expect(screen.getByRole('link', { name: 'Loja' })).toHaveAttribute('href', '/loja');
    expect(screen.getByRole('link', { name: 'Conta' })).toHaveAttribute('href', '/conta');
    expect(screen.getAllByRole('link')).toHaveLength(5);
    expect(screen.queryByRole('link', { name: 'Design System' })).not.toBeInTheDocument();
  });

  it.each([
    ['/', 'Bancada FEN'],
    ['/aprender', 'Aprender'],
    ['/ligas', 'Ligas'],
    ['/loja', 'Loja'],
    ['/conta', 'Conta'],
    ['/aprender/licao/abc', 'Aprender'],
  ])('marca aria-current apenas no link ativo para %s', (path, label) => {
    pathnameMock.mockReturnValue(path);
    render(<AppNav />);
    const current = screen
      .getAllByRole('link')
      .filter((l) => l.getAttribute('aria-current') === 'page');
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveAccessibleName(label);
  });

  it('não marca nenhum link sem pathname', () => {
    pathnameMock.mockReturnValue(null);
    render(<AppNav />);
    expect(screen.getAllByRole('link').filter((l) => l.hasAttribute('aria-current'))).toHaveLength(
      0
    );
  });
});

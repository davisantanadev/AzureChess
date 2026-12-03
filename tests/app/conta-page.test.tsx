import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/app/conta/_components/account-root', () => ({
  AccountRoot: () => <div data-testid="account-root" />,
}));
vi.mock('@/app/_client/gamification-hud-slot', () => ({
  GamificationHudSlot: () => <div data-testid="hud-slot" />,
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/conta' }));

import ContaPage, { metadata } from '@/app/conta/page';

describe('/conta (PR 3.5)', () => {
  it('título "Conta · AzureChess" e noindex', () => {
    expect(metadata.title).toBe('Conta · AzureChess');
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it('monta AppNav, HUD e a raiz client da conta', () => {
    render(<ContaPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Conta' })).toBeInTheDocument();
    expect(screen.getByRole('navigation')).toBeInTheDocument();
    expect(screen.getByTestId('hud-slot')).toBeInTheDocument();
    expect(screen.getByTestId('account-root')).toBeInTheDocument();
  });

  it('o layout monta o GuestSessionBootstrap', () => {
    const src = readFileSync(resolve(__dirname, '../../src/app/conta/layout.tsx'), 'utf8');
    expect(src).toContain('<GuestSessionBootstrap />');
  });
});

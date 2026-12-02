import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/adapters/auth/auth-client', () => ({
  authClient: { getSession: vi.fn(async () => ({ data: null, error: null })) },
}));
vi.mock('@/shared/design-system/gamification-hud', () => ({
  GamificationHud: (p: { density?: string }) => <div data-testid="hud" data-density={p.density} />,
}));

import { GamificationHudSlot } from '@/app/_client/gamification-hud-slot';

describe('GamificationHudSlot density', () => {
  afterEach(cleanup);
  const wrap = (ui: React.ReactNode) => (
    <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>
  );

  it('repassa density="compact"', () => {
    render(wrap(<GamificationHudSlot density="compact" />));
    expect(screen.getByTestId('hud')).toHaveAttribute('data-density', 'compact');
  });

  it('sem density não repassa (regular por padrão)', () => {
    render(wrap(<GamificationHudSlot />));
    expect(screen.getByTestId('hud')).not.toHaveAttribute('data-density');
  });
});

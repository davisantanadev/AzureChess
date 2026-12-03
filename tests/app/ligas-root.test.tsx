import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const authMock = vi.hoisted(() => ({
  getSession: vi.fn(),
  signIn: { anonymous: vi.fn() },
}));
const apiMock = vi.hoisted(() => ({ fetchCurrentLeague: vi.fn(), fetchProfile: vi.fn() }));
vi.mock('@/adapters/auth/auth-client', () => ({ authClient: authMock }));
vi.mock('@/app/_client/gamification-api', () => ({ gamificationApi: apiMock }));
vi.mock('next/navigation', () => ({ usePathname: () => '/ligas' }));

import { LeaguesRoot } from '@/app/ligas/_components/leagues-root';

function renderRoot(): void {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LeaguesRoot />
    </QueryClientProvider>
  );
}

describe('LeaguesRoot', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMock.fetchProfile.mockResolvedValue(new Promise(() => undefined));
  });
  afterEach(cleanup);

  it('não busca a coorte sem sessão', async () => {
    authMock.getSession.mockResolvedValue({ data: null, error: null });
    renderRoot();
    await screen.findByText('Carregando a liga...');
    expect(apiMock.fetchCurrentLeague).not.toHaveBeenCalled();
  });

  it('busca e mostra a coorte com sessão', async () => {
    authMock.getSession.mockResolvedValue({ data: { user: { isAnonymous: true } }, error: null });
    apiMock.fetchCurrentLeague.mockResolvedValue({
      cohortId: 'c',
      weekKey: '2026-W49',
      tier: 'peao',
      endsAtMs: Date.now() + 86_400_000,
      standings: [
        {
          userId: 'u1',
          displayName: 'Ana',
          weeklyXp: 10,
          updatedAtMs: 1,
          rank: 1,
          zone: 'promotion',
          isCurrentUser: true,
        },
      ],
    });
    renderRoot();
    expect(await screen.findByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('Zona de Promoção')).toBeInTheDocument();
  });

  it('mostra erro quando a coorte falha', async () => {
    authMock.getSession.mockResolvedValue({ data: { user: { isAnonymous: true } }, error: null });
    apiMock.fetchCurrentLeague.mockRejectedValue(new Error('x'));
    renderRoot();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});

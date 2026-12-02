import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const authMock = vi.hoisted(() => ({
  getSession: vi.fn(async () => ({ data: { user: { isAnonymous: true } }, error: null })),
  signIn: { anonymous: vi.fn() },
}));
vi.mock('@/adapters/auth/auth-client', () => ({ authClient: authMock }));
vi.mock('@/app/_client/progress-sync', () => ({ syncTrailProgressOnce: vi.fn(async () => 'x') }));

import AprenderLayout from '@/app/aprender/layout';
import { resetGuestBootstrapForTests } from '@/app/guest-session-bootstrap';

describe('bootstrap de convidado só em /aprender (I6)', () => {
  beforeEach(() => {
    resetGuestBootstrapForTests();
    authMock.getSession.mockClear();
  });
  afterEach(cleanup);

  it('o layout de /aprender renderiza os filhos e dispara o bootstrap', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AprenderLayout>
          <p>conteudo</p>
        </AprenderLayout>
      </QueryClientProvider>
    );
    expect(screen.getByText('conteudo')).toBeInTheDocument();
    await waitFor(() => expect(authMock.getSession).toHaveBeenCalledTimes(1));
  });

  it('o RootLayout não monta o bootstrap (/ e /design-system não criam convidados)', () => {
    const source = readFileSync(resolve(import.meta.dirname, '../../src/app/layout.tsx'), 'utf8');
    expect(source).not.toContain('GuestSessionBootstrap');
    expect(source).toContain('QueryProvider');
  });
});

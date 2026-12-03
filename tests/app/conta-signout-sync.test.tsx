import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const authMock = vi.hoisted(() => ({
  getSession: vi.fn(),
  signUp: { email: vi.fn() },
  signIn: { email: vi.fn(), anonymous: vi.fn() },
  signOut: vi.fn(),
}));
const apiMock = vi.hoisted(() => ({
  fetchProfile: vi.fn(),
  fetchProgress: vi.fn(),
  migrateGuestProgress: vi.fn(),
}));
const navigateMock = vi.hoisted(() => vi.fn());
const captured = vi.hoisted(() => ({ props: null as Record<string, unknown> | null }));

vi.mock('@/adapters/auth/auth-client', () => ({ authClient: authMock }));
vi.mock('@/app/_client/gamification-api', () => ({ gamificationApi: apiMock }));
vi.mock('@/app/conta/_components/hard-navigate', () => ({ hardNavigate: navigateMock }));
vi.mock('@/features/account', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/account')>();
  return {
    ...actual,
    AccountView: (props: Record<string, unknown>) => {
      captured.props = props;
      return actual.AccountView(props as never);
    },
  };
});

import { AccountRoot } from '@/app/conta/_components/account-root';
import { getTrailProgressPort, resetTrailProgressPortForTests } from '@/app/_client/trail-progress';
import { TRAIL_PROGRESS_STORAGE_KEY } from '@/adapters/storage/local-trail-progress-adapter';
import { BOARD_THEME_STORAGE_KEY } from '@/shared/design-system/preferences-bootstrap';

const MEMBER = {
  data: { user: { id: 'u1', isAnonymous: false, email: 'ana@exemplo.com', name: 'Ana' } },
  error: null,
};
const ACCOUNT_TRAIL = {
  version: 1,
  completedLessonIds: ['lesson_01', 'lesson_02'],
  skippedUnitIds: [],
  lessonBestAccuracy: { lesson_01: 90 },
};

function renderRoot() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AccountRoot />
    </QueryClientProvider>
  );
  return userEvent.setup();
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  resetTrailProgressPortForTests();
  captured.props = null;
  localStorage.setItem(TRAIL_PROGRESS_STORAGE_KEY, JSON.stringify(ACCOUNT_TRAIL));
  localStorage.setItem(BOARD_THEME_STORAGE_KEY, 'board_theme_emerald');
  authMock.getSession.mockResolvedValue(MEMBER);
  authMock.signOut.mockResolvedValue({ data: { success: true }, error: null });
  apiMock.fetchProfile.mockResolvedValue({
    xpTotal: 1,
    streak: { count: 1, timezone: 'America/Sao_Paulo' },
  });
  apiMock.fetchProgress.mockResolvedValue(ACCOUNT_TRAIL);
  apiMock.migrateGuestProgress.mockResolvedValue({ ok: true, data: {} });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Sair: sincroniza a trilha antes e limpa o aparelho depois (I1)', () => {
  it('sincroniza (envio ANTES do signOut), depois limpa trilha e cache de tema e vai a /aprender', async () => {
    const user = renderRoot();
    await user.click(await screen.findByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/aprender'));
    expect(apiMock.migrateGuestProgress).toHaveBeenCalledWith(
      expect.objectContaining({ completedLessonIds: ['lesson_01', 'lesson_02'] })
    );
    expect(apiMock.migrateGuestProgress.mock.invocationCallOrder[0]).toBeLessThan(
      authMock.signOut.mock.invocationCallOrder[0] ?? 0
    );
    expect(localStorage.getItem(TRAIL_PROGRESS_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(BOARD_THEME_STORAGE_KEY)).toBeNull();
  });

  it('vazamento: depois de sair, a trilha da conta não existe para o próximo convidado', async () => {
    const user = renderRoot();
    await user.click(await screen.findByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(navigateMock).toHaveBeenCalled());
    expect(getTrailProgressPort().load().completedLessonIds).toEqual([]);
    // O próximo convidado sincroniza só o que ele mesmo jogou: nada a enviar.
    apiMock.migrateGuestProgress.mockClear();
    const { syncTrailProgress } = await import('@/app/_client/progress-sync');
    apiMock.fetchProgress.mockResolvedValue({ ...ACCOUNT_TRAIL, completedLessonIds: [] });
    await syncTrailProgress({ port: getTrailProgressPort(), api: apiMock as never });
    expect(apiMock.migrateGuestProgress).not.toHaveBeenCalled();
  });

  it('offline: pede confirmação acessível; cancelar mantém sessão e trilha', async () => {
    apiMock.migrateGuestProgress.mockResolvedValue({
      ok: false,
      kind: 'unavailable',
      message: 'offline',
    });
    const user = renderRoot();
    await user.click(await screen.findByRole('button', { name: 'Sair' }));
    const dialog = await screen.findByRole('dialog', { hidden: true });
    expect(dialog).toHaveTextContent('Há progresso não salvo neste aparelho. Sair mesmo assim?');
    expect(authMock.signOut).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Cancelar', hidden: true }));
    await waitFor(() => expect(screen.queryByRole('dialog', { hidden: true })).toBeNull());
    expect(authMock.signOut).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
    expect(localStorage.getItem(TRAIL_PROGRESS_STORAGE_KEY)).not.toBeNull();
    expect(localStorage.getItem(BOARD_THEME_STORAGE_KEY)).not.toBeNull();
  });

  it('offline: confirmar sai e limpa tudo', async () => {
    apiMock.migrateGuestProgress.mockResolvedValue({
      ok: false,
      kind: 'unavailable',
      message: 'offline',
    });
    const user = renderRoot();
    await user.click(await screen.findByRole('button', { name: 'Sair' }));
    await user.click(await screen.findByRole('button', { name: 'Sair mesmo assim', hidden: true }));
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/aprender'));
    expect(authMock.signOut).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(TRAIL_PROGRESS_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(BOARD_THEME_STORAGE_KEY)).toBeNull();
  });

  it('signOut com erro: não limpa nada e não navega', async () => {
    authMock.signOut.mockRejectedValue(new TypeError('Failed to fetch'));
    const user = renderRoot();
    await user.click(await screen.findByRole('button', { name: 'Sair' }));
    await screen.findByRole('alert');
    expect(navigateMock).not.toHaveBeenCalled();
    expect(localStorage.getItem(TRAIL_PROGRESS_STORAGE_KEY)).not.toBeNull();
  });
});

describe('M4: falha ao ler a sessão em /conta', () => {
  it('passa sessionError e onRetrySession (o retry relê a sessão) e currentTimezone', async () => {
    authMock.getSession.mockResolvedValueOnce({ data: null, error: { message: 'rede' } });
    renderRoot();
    await waitFor(() => expect(captured.props?.sessionError).toBe(true));
    expect(typeof captured.props?.onRetrySession).toBe('function');
    expect(authMock.getSession).toHaveBeenCalledTimes(1);
    (captured.props?.onRetrySession as () => void)();
    await waitFor(() => expect(authMock.getSession).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(captured.props?.sessionError).toBe(false));
    await waitFor(() => expect(captured.props?.currentTimezone).toBe('America/Sao_Paulo'));
  });
});

describe('I3: Idempotency-Key do fuso por valor escolhido até sucesso', () => {
  it('reutiliza a chave no retry do mesmo valor; chave nova após sucesso', async () => {
    const keys: string[] = [];
    let fail = true;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) => {
        keys.push(new Headers(init?.headers).get('Idempotency-Key') ?? '');
        if (fail) throw new TypeError('offline');
        return new Response(JSON.stringify({ timezone: 'Europe/Lisbon' }), { status: 200 });
      })
    );
    renderRoot();
    await waitFor(() => expect(captured.props?.onChangeTimezone).toBeTypeOf('function'));
    const change = (tz: string) =>
      (captured.props?.onChangeTimezone as (tz: string) => Promise<{ ok: boolean }>)(tz);
    await change('Europe/Lisbon');
    await change('Europe/Lisbon');
    fail = false;
    await change('Europe/Lisbon');
    await change('Europe/Lisbon');
    expect(keys).toHaveLength(4);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[1]).toBe(keys[2]);
    expect(keys[3]).not.toBe(keys[2]);
  });
});

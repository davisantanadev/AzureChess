import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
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
const syncMock = vi.hoisted(() => vi.fn());
const navigateMock = vi.hoisted(() => vi.fn());
const portMock = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn(), reset: vi.fn() }));

vi.mock('@/adapters/auth/auth-client', () => ({ authClient: authMock }));
vi.mock('@/app/_client/gamification-api', () => ({ gamificationApi: apiMock }));
vi.mock('@/app/_client/progress-sync', () => ({ syncTrailProgress: syncMock }));
vi.mock('@/app/_client/trail-progress', () => ({ getTrailProgressPort: () => portMock }));
vi.mock('@/app/conta/_components/hard-navigate', () => ({ hardNavigate: navigateMock }));

import { AccountRoot } from '@/app/conta/_components/account-root';
import { postTimezone } from '@/app/conta/_components/timezone-api';
import { queryKeys } from '@/app/_client/query-keys';
import { NETWORK_ERROR_MESSAGE, TIMEZONE_LOCKED_MESSAGE } from '@/features/account';

const GUEST = {
  data: { user: { id: 'g1', isAnonymous: true, email: 'x@anon', name: '' } },
  error: null,
};
const MEMBER = {
  data: { user: { id: 'u1', isAnonymous: false, email: 'ana@exemplo.com', name: 'Ana' } },
  error: null,
};

function renderRoot() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={client}>
      <AccountRoot />
    </QueryClientProvider>
  );
  return { client, invalidate, user };
}

function invalidatedKeys(invalidate: { mock: { calls: readonly unknown[][] } }): unknown[] {
  return invalidate.mock.calls.map(
    (call) => (call[0] as { queryKey?: unknown } | undefined)?.queryKey
  );
}

async function fillSignUp(user: ReturnType<typeof userEvent.setup>) {
  const form = within(await screen.findByRole('form', { name: 'Criar conta' }));
  await user.type(form.getByLabelText('Nome'), 'Ana');
  await user.type(form.getByLabelText('E-mail'), 'ana@exemplo.com');
  await user.type(form.getByLabelText('Senha'), 'senha-forte-1');
  await user.type(form.getByLabelText('Confirmar senha'), 'senha-forte-1');
  return form;
}

beforeEach(() => {
  vi.clearAllMocks();
  apiMock.fetchProfile.mockResolvedValue({
    xpTotal: 120,
    streak: { count: 3, timezone: 'America/Sao_Paulo' },
  });
  apiMock.fetchProgress.mockResolvedValue({
    version: 1,
    completedLessonIds: ['lesson_01', 'lesson_02'],
    skippedUnitIds: [],
    lessonBestAccuracy: {},
  });
  syncMock.mockResolvedValue('synced');
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('AccountRoot — convidado', () => {
  it('mostra o resumo do perfil e da trilha', async () => {
    authMock.getSession.mockResolvedValue(GUEST);
    renderRoot();
    expect(await screen.findByText('120')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('Criar conta: chama signUp.email, sincroniza a trilha e invalida todas as queries', async () => {
    authMock.getSession.mockResolvedValue(GUEST);
    authMock.signUp.email.mockResolvedValue({ data: {}, error: null });
    const { invalidate, user } = renderRoot();
    const form = await fillSignUp(user);
    await user.click(form.getByRole('button', { name: 'Criar conta' }));

    await waitFor(() => expect(authMock.signUp.email).toHaveBeenCalledTimes(1));
    expect(authMock.signUp.email).toHaveBeenCalledWith({
      name: 'Ana',
      email: 'ana@exemplo.com',
      password: 'senha-forte-1',
    });
    await waitFor(() => expect(syncMock).toHaveBeenCalledTimes(1));
    expect(syncMock).toHaveBeenCalledWith({ port: portMock, api: apiMock });
    await waitFor(() =>
      expect(invalidatedKeys(invalidate)).toEqual(
        expect.arrayContaining([
          queryKeys.profile,
          queryKeys.progress,
          queryKeys.league,
          queryKeys.shop,
          queryKeys.session,
        ])
      )
    );
    // A sincronização roda ANTES da invalidação (o refetch já vê a trilha enviada).
    expect(syncMock.mock.invocationCallOrder[0]).toBeLessThan(
      invalidate.mock.invocationCallOrder[0] ?? Infinity
    );
  });

  it('Criar conta com erro de rede: alerta pt-BR, nada é sincronizado e os campos ficam', async () => {
    authMock.getSession.mockResolvedValue(GUEST);
    authMock.signUp.email.mockRejectedValue(new TypeError('Failed to fetch'));
    const { invalidate, user } = renderRoot();
    const form = await fillSignUp(user);
    await user.click(form.getByRole('button', { name: 'Criar conta' }));

    expect(await form.findByText(NETWORK_ERROR_MESSAGE)).toBeInTheDocument();
    expect(form.getByLabelText('Nome')).toHaveValue('Ana');
    expect(form.getByLabelText('E-mail')).toHaveValue('ana@exemplo.com');
    expect(form.getByLabelText('Senha')).toHaveValue('senha-forte-1');
    expect(syncMock).not.toHaveBeenCalled();
    expect(invalidatedKeys(invalidate)).not.toContain(queryKeys.session);
  });

  it('Criar conta com e-mail já usado: erro traduzido no campo, sem sincronizar', async () => {
    authMock.getSession.mockResolvedValue(GUEST);
    authMock.signUp.email.mockResolvedValue({
      data: null,
      error: { code: 'USER_ALREADY_EXISTS', status: 422, message: 'User already exists' },
    });
    const { user } = renderRoot();
    const form = await fillSignUp(user);
    await user.click(form.getByRole('button', { name: 'Criar conta' }));
    expect(await form.findByText(/Este e-mail já tem uma conta/)).toBeInTheDocument();
    expect(syncMock).not.toHaveBeenCalled();
  });

  it('Entrar: chama signIn.email, sincroniza a trilha e invalida as queries', async () => {
    authMock.getSession.mockResolvedValue(GUEST);
    authMock.signIn.email.mockResolvedValue({ data: {}, error: null });
    const { invalidate, user } = renderRoot();
    const form = within(await screen.findByRole('form', { name: /Já tenho conta/ }));
    await user.type(form.getByLabelText('E-mail'), ' ana@exemplo.com ');
    await user.type(form.getByLabelText('Senha'), 'senha-forte-1');
    await user.click(form.getByRole('button', { name: 'Entrar' }));

    await waitFor(() =>
      expect(authMock.signIn.email).toHaveBeenCalledWith({
        email: 'ana@exemplo.com',
        password: 'senha-forte-1',
      })
    );
    await waitFor(() => expect(syncMock).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(invalidatedKeys(invalidate)).toEqual(
        expect.arrayContaining([queryKeys.profile, queryKeys.progress, queryKeys.session])
      )
    );
  });

  it('Entrar com 429: mensagem de limite e senha preservada', async () => {
    authMock.getSession.mockResolvedValue(GUEST);
    authMock.signIn.email.mockResolvedValue({
      data: null,
      error: { status: 429, message: 'Too many requests' },
    });
    const { user } = renderRoot();
    const form = within(await screen.findByRole('form', { name: /Já tenho conta/ }));
    await user.type(form.getByLabelText('E-mail'), 'ana@exemplo.com');
    await user.type(form.getByLabelText('Senha'), 'senha-forte-1');
    await user.click(form.getByRole('button', { name: 'Entrar' }));
    expect(await form.findByText(/Muitas tentativas/)).toBeInTheDocument();
    expect(form.getByLabelText('Senha')).toHaveValue('senha-forte-1');
    expect(syncMock).not.toHaveBeenCalled();
  });
});

describe('AccountRoot — conta', () => {
  it('mostra nome/e-mail; Sair chama signOut e recarrega /aprender', async () => {
    authMock.getSession.mockResolvedValue(MEMBER);
    authMock.signOut.mockResolvedValue({ data: { success: true }, error: null });
    const { user } = renderRoot();
    expect(await screen.findByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('ana@exemplo.com')).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Criar conta' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(authMock.signOut).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/aprender'));
  });

  it('Sair com erro de rede: alerta e continua na página', async () => {
    authMock.getSession.mockResolvedValue(MEMBER);
    authMock.signOut.mockRejectedValue(new TypeError('Failed to fetch'));
    const { user } = renderRoot();
    await user.click(await screen.findByRole('button', { name: 'Sair' }));
    expect(await screen.findByText(NETWORK_ERROR_MESSAGE)).toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();
  });
});

describe('AccountRoot — fuso horário', () => {
  it('TIMEZONE_LOCKED_TODAY (422) vira mensagem pt-BR e o perfil não é invalidado', async () => {
    authMock.getSession.mockResolvedValue(GUEST);
    const fetchMock = vi.fn(async () =>
      Response.json(
        { error: { code: 'TIMEZONE_LOCKED_TODAY', message: 'Você já registrou atividade hoje.' } },
        { status: 422 }
      )
    );
    vi.stubGlobal('fetch', fetchMock);
    const { invalidate, user } = renderRoot();
    await screen.findByText('120');
    await user.selectOptions(screen.getByLabelText('Fuso horário'), 'Europe/Lisbon');
    await user.click(screen.getByRole('button', { name: 'Salvar fuso' }));

    expect(await screen.findByText(TIMEZONE_LOCKED_MESSAGE)).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/gamification/timezone');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({ timezone: 'Europe/Lisbon' });
    expect(new Headers(init.headers).get('Idempotency-Key')).toMatch(/^[A-Za-z0-9_:-]{8,128}$/);
    expect(invalidatedKeys(invalidate)).not.toContain(queryKeys.profile);
  });

  it('sucesso: confirma e invalida o perfil', async () => {
    authMock.getSession.mockResolvedValue(GUEST);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ timezone: 'America/Recife' }))
    );
    const { invalidate, user } = renderRoot();
    await screen.findByText('120');
    await user.selectOptions(screen.getByLabelText('Fuso horário'), 'America/Recife');
    await user.click(screen.getByRole('button', { name: 'Salvar fuso' }));
    expect(await screen.findByText('Fuso salvo: America/Recife.')).toBeInTheDocument();
    expect(invalidatedKeys(invalidate)).toContain(queryKeys.profile);
  });
});

describe('postTimezone', () => {
  it('rede fora: não lança e devolve mensagem pt-BR', async () => {
    const result = await postTimezone('UTC', async () => {
      throw new TypeError('offline');
    });
    expect(result).toEqual({ ok: false, message: expect.stringMatching(/Sem conexão/) });
  });

  it('429 e 401 viram mensagens pt-BR', async () => {
    const rate = await postTimezone('UTC', async () =>
      Response.json({ error: { code: 'RATE_LIMITED', message: 'x' } }, { status: 429 })
    );
    expect(rate).toMatchObject({
      ok: false,
      code: 'RATE_LIMITED',
      message: expect.stringMatching(/Muitas/),
    });
    const unauth = await postTimezone('UTC', async () =>
      Response.json({ error: { code: 'UNAUTHENTICATED', message: 'x' } }, { status: 401 })
    );
    expect(unauth).toMatchObject({ ok: false, message: expect.stringMatching(/sessão expirou/) });
  });
});

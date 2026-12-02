// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Composition Root da autenticação (`src/app/_server/{db,auth,session}.ts` + rota
 * `/api/auth/[...all]`) em modo SEM banco (memoryAdapter). `onGuestLinked` do container é
 * mockado: a migração do progresso em si é do caso de uso do outro módulo.
 */
const onGuestLinked = vi.hoisted(() =>
  vi.fn<
    (input: { fromUserId: string; toUserId: string; kind: 'sign-up' | 'sign-in' }) => Promise<void>
  >(async () => {})
);
vi.mock('@/app/_server/container', () => ({ onGuestLinked }));

const BASE_URL = 'http://localhost:3000';
const SECRET = 'segredo-de-teste-fixo-com-mais-de-32-caracteres!!';

let ip = 0;
function post(path: string, body: unknown, cookie?: string): Request {
  const headers = new Headers({
    origin: BASE_URL,
    'content-type': 'application/json',
    'x-forwarded-for': `10.9.0.${++ip}`,
  });
  if (cookie) headers.set('cookie', cookie);
  return new Request(`${BASE_URL}/api/auth${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

const cookieOf = (res: Response) =>
  res.headers
    .getSetCookie()
    .map((c) => c.split(';')[0]!)
    .join('; ');

async function loadModules() {
  const auth = await import('@/app/_server/auth');
  const session = await import('@/app/_server/session');
  const route = await import('@/app/api/auth/[...all]/route');
  const db = await import('@/app/_server/db');
  auth.resetAuthForTests();
  return { auth, session, route, db };
}

beforeEach(() => {
  vi.stubEnv('DATABASE_URL', '');
  vi.stubEnv('BETTER_AUTH_SECRET', SECRET);
  vi.stubEnv('BETTER_AUTH_URL', BASE_URL);
  onGuestLinked.mockClear();
});

afterEach(async () => {
  vi.unstubAllEnvs();
  (await import('@/app/_server/auth')).resetAuthForTests();
});

describe('getDatabase', () => {
  it('sem DATABASE_URL => null (modo sem banco), sem conectar', async () => {
    const { db } = await loadModules();
    expect(db.getDatabase()).toBeNull();
  });

  it('com DATABASE_URL => singleton lazy (mesma instância; nenhuma query na criação)', async () => {
    vi.stubEnv('DATABASE_URL', 'postgres://u:p@127.0.0.1:1/nao_conecta');
    const { db } = await loadModules();
    const a = db.getDatabase();
    expect(a).not.toBeNull();
    expect(db.getDatabase()).toBe(a);
  });
});

describe('getAuth: configuração em produção falha fechado (só em runtime)', () => {
  it('importar a rota e os módulos não valida env nem conecta (build sem envs)', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BETTER_AUTH_SECRET', '');
    vi.stubEnv('BETTER_AUTH_URL', '');
    const { route } = await loadModules();
    expect(typeof route.GET).toBe('function');
    expect(typeof route.POST).toBe('function');
  });

  it.each([
    ['sem segredo', { BETTER_AUTH_SECRET: '' }, /BETTER_AUTH_SECRET/],
    ['segredo curto', { BETTER_AUTH_SECRET: 'curto' }, /BETTER_AUTH_SECRET/],
    [
      'placeholder do .env.example',
      { BETTER_AUTH_SECRET: 'troque-por-um-segredo-aleatorio-com-32-caracteres-ou-mais' },
      /BETTER_AUTH_SECRET/,
    ],
    ['sem BETTER_AUTH_URL', { BETTER_AUTH_URL: '' }, /BETTER_AUTH_URL/],
    ['sem banco', {}, /DATABASE_URL/],
  ] as const)('%s => AuthConfigError', async (_label, env, message) => {
    vi.stubEnv('NODE_ENV', 'production');
    for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
    const { auth } = await loadModules();
    expect(() => auth.getAuth()).toThrow(auth.AuthConfigError);
    expect(() => auth.getAuth()).toThrow(message);
  });

  it('a mensagem de erro nunca contém o valor do segredo', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BETTER_AUTH_SECRET', 'segredo-curto-x');
    const { auth } = await loadModules();
    expect(() => auth.getAuth()).toThrow(/^(?!.*segredo-curto-x).*$/s);
  });

  it('em dev/teste sem banco usa memoryAdapter (getAuth é singleton)', async () => {
    const { auth } = await loadModules();
    expect(auth.getAuth()).toBe(auth.getAuth());
  });
});

describe('getSessionUser (única fonte do userId)', () => {
  it('sem cookie => null', async () => {
    const { session } = await loadModules();
    expect(await session.getSessionUser(new Headers())).toBeNull();
  });

  it('sessão anônima criada pela rota => { userId, isAnonymous: true }', async () => {
    const { session, route } = await loadModules();
    const res = await route.POST(post('/sign-in/anonymous', {}));
    expect(res.status).toBe(200);
    const user = await session.getSessionUser(new Headers({ cookie: cookieOf(res) }));
    expect(user).toEqual({ userId: expect.any(String), isAnonymous: true, name: 'Convidado' });
  });

  it('cookie adulterado => null', async () => {
    const { session, route } = await loadModules();
    const res = await route.POST(post('/sign-in/anonymous', {}));
    const tampered = cookieOf(res).replace(
      /session_token=([^;])/,
      (_m, c: string) => `session_token=${c === 'A' ? 'B' : 'A'}`
    );
    expect(tampered).not.toBe(cookieOf(res));
    expect(await session.getSessionUser(new Headers({ cookie: tampered }))).toBeNull();
  });

  it('sign-up a partir da sessão anônima chama onGuestLinked do container uma vez', async () => {
    const { session, route } = await loadModules();
    const anonRes = await route.POST(post('/sign-in/anonymous', {}));
    const anon = await session.getSessionUser(new Headers({ cookie: cookieOf(anonRes) }));

    const res = await route.POST(
      post(
        '/sign-up/email',
        { email: 'conta@example.com', password: 'senha-forte-123', name: 'Conta' },
        cookieOf(anonRes)
      )
    );
    expect(res.status).toBe(200);
    const linked = await session.getSessionUser(new Headers({ cookie: cookieOf(res) }));
    expect(linked).toMatchObject({ isAnonymous: false, name: 'Conta' });

    expect(onGuestLinked).toHaveBeenCalledTimes(1);
    expect(onGuestLinked).toHaveBeenCalledWith({
      fromUserId: anon!.userId,
      toUserId: linked!.userId,
      kind: 'sign-up',
    });
  });

  it('modo sem banco: sessões sobrevivem a um novo getAuth() e à reavaliação dos módulos (HMR)', async () => {
    const first = await loadModules();
    const res = await first.route.POST(post('/sign-in/anonymous', {}));
    const cookie = cookieOf(res);
    const before = await first.session.getSessionUser(new Headers({ cookie }));
    expect(before).not.toBeNull();

    // Simula o HMR do `next dev`: módulos reavaliados => novo singleton do Better Auth.
    vi.resetModules();
    const second = await loadModules();
    expect(second.auth.getAuth()).not.toBe(first.auth.getAuth());
    expect(await second.session.getSessionUser(new Headers({ cookie }))).toEqual(before);
  });
});

describe('IP do cliente (AUTH_TRUSTED_IP_HEADER / AUTH_TRUSTED_PROXIES)', () => {
  function signInWith(headers: Record<string, string>) {
    return new Request(`${BASE_URL}/api/auth/sign-in/email`, {
      method: 'POST',
      headers: { origin: BASE_URL, 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ email: 'ninguem@example.com', password: 'errada-xyz-123' }),
    });
  }

  it('AUTH_TRUSTED_IP_HEADER define o header lido: x-forwarded-for variável não escapa do limite', async () => {
    vi.stubEnv('AUTH_TRUSTED_IP_HEADER', 'X-Real-IP');
    const { route } = await loadModules();
    const statuses: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      const res = await route.POST(
        signInWith({ 'x-real-ip': '198.51.100.77', 'x-forwarded-for': `203.0.113.${i + 1}` })
      );
      statuses.push(res.status);
    }
    expect(statuses[3]).toBe(429);
  });

  it('AUTH_TRUSTED_IP_HEADER inválido => AuthConfigError (nome de header)', async () => {
    vi.stubEnv('AUTH_TRUSTED_IP_HEADER', 'x-real-ip; drop');
    const { auth } = await loadModules();
    expect(() => auth.getAuth()).toThrow(auth.AuthConfigError);
    expect(() => auth.getAuth()).toThrow(/AUTH_TRUSTED_IP_HEADER/);
  });

  it('AUTH_TRUSTED_PROXIES com entrada que não é IP/CIDR => AuthConfigError', async () => {
    vi.stubEnv('AUTH_TRUSTED_PROXIES', '10.0.0.1, proxy.interno');
    const { auth } = await loadModules();
    expect(() => auth.getAuth()).toThrow(/AUTH_TRUSTED_PROXIES/);
  });

  it('AUTH_TRUSTED_PROXIES válido: cliente resolvido da direita para a esquerda', async () => {
    vi.stubEnv('AUTH_TRUSTED_PROXIES', '10.0.0.1, 10.1.0.0/16');
    const { route } = await loadModules();
    const statuses: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      const res = await route.POST(
        signInWith({ 'x-forwarded-for': `203.0.113.${i + 1}, 192.0.2.77, 10.1.2.3, 10.0.0.1` })
      );
      statuses.push(res.status);
    }
    expect(statuses[3]).toBe(429);
    const other = await route.POST(signInWith({ 'x-forwarded-for': '192.0.2.78, 10.0.0.1' }));
    expect(other.status).toBe(401);
  });
});

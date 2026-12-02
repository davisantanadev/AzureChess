// @vitest-environment node
import { eq, sql } from 'drizzle-orm';
import type { MemoryDB } from 'better-auth/adapters/memory';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createAuth, readSessionUser, type AzureAuth, type OnGuestLinked } from '@/adapters/auth';
import { DrizzleLeagueRepository } from '@/adapters/db-drizzle-postgres';
import type { Db } from '@/adapters/db-drizzle-postgres/client';
import * as schema from '@/adapters/db-drizzle-postgres/schema';
import { createMigratedPglite, type TestDb } from '../db/pglite-db';

/**
 * Contrato de acesso do Better Auth, exercitado via `auth.handler` (HTTP real: cookies
 * assinados, CSRF/origin check, rate limit) sobre os dois modos de armazenamento:
 * `memoryAdapter` (sem banco) e `drizzleAdapter` sobre PGlite com as migrations REAIS.
 */
const BASE_URL = 'http://localhost:3000';
const SECRET = 'segredo-de-teste-fixo-com-mais-de-32-caracteres!!';
const PASSWORD = 'senha-forte-123';

let ipCounter = 0;
/** IP novo por cenário: o rate limit (memória) é por IP + rota. */
const nextIp = () => `10.0.${Math.floor(++ipCounter / 250)}.${ipCounter % 250}`;

interface CallOptions {
  body?: unknown;
  cookie?: string | undefined;
  ip?: string;
  method?: 'GET' | 'POST';
}

function call(auth: AzureAuth, path: string, opts: CallOptions = {}): Promise<Response> {
  const method = opts.method ?? 'POST';
  const headers = new Headers({
    origin: BASE_URL,
    'x-forwarded-for': opts.ip ?? nextIp(),
  });
  if (method === 'POST') headers.set('content-type', 'application/json');
  if (opts.cookie) headers.set('cookie', opts.cookie);
  return auth.handler(
    new Request(`${BASE_URL}/api/auth${path}`, {
      method,
      headers,
      ...(method === 'POST' ? { body: JSON.stringify(opts.body ?? {}) } : {}),
    })
  );
}

/** `Set-Cookie` -> header `Cookie` (só nome=valor). */
function cookieHeader(res: Response): string {
  return res.headers
    .getSetCookie()
    .map((c) => c.split(';')[0]!)
    .join('; ');
}

function sessionHeaders(cookie: string): Headers {
  return new Headers({ cookie });
}

async function signInAnonymous(auth: AzureAuth) {
  const res = await call(auth, '/sign-in/anonymous');
  expect(res.status).toBe(200);
  const cookie = cookieHeader(res);
  const user = await readSessionUser(auth, sessionHeaders(cookie));
  expect(user).not.toBeNull();
  return { res, cookie, userId: user!.userId };
}

async function signUp(auth: AzureAuth, email: string, cookie?: string, password = PASSWORD) {
  return call(auth, '/sign-up/email', {
    body: { email, password, name: 'Ana Xadrez' },
    cookie,
  });
}

interface Harness {
  auth: AzureAuth;
  onGuestLinked: ReturnType<typeof vi.fn<OnGuestLinked>>;
  userExists: (id: string) => Promise<boolean>;
  storedPassword: (userId: string) => Promise<string | null>;
}

type HarnessFactory = (onGuestLinked?: OnGuestLinked) => Promise<Harness>;

let pg: TestDb;

beforeAll(async () => {
  pg = await createMigratedPglite();
}, 60_000);

afterAll(async () => {
  await pg.close();
});

const memoryHarness: HarnessFactory = async (impl) => {
  const store: MemoryDB = {};
  const onGuestLinked = vi.fn<OnGuestLinked>(impl ?? (async () => undefined));
  const auth = createAuth({
    db: null,
    secret: SECRET,
    baseURL: BASE_URL,
    onGuestLinked,
    memoryStore: store,
  });
  return {
    auth,
    onGuestLinked,
    userExists: async (id) => (store.user ?? []).some((u: { id: string }) => u.id === id),
    storedPassword: async (userId) =>
      (store.account ?? []).find((a: { userId: string }) => a.userId === userId)?.password ?? null,
  };
};

const pgliteHarness: HarnessFactory = async (impl) => {
  const db = pg.db;
  const onGuestLinked = vi.fn<OnGuestLinked>(impl ?? (async () => undefined));
  const auth = createAuth({ db, secret: SECRET, baseURL: BASE_URL, onGuestLinked });
  return {
    auth,
    onGuestLinked,
    userExists: async (id) =>
      (await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.id, id)))
        .length === 1,
    storedPassword: async (userId) => {
      const [row] = await db
        .select({ password: schema.accounts.password })
        .from(schema.accounts)
        .where(eq(schema.accounts.userId, userId));
      return row?.password ?? null;
    },
  };
};

let emailCounter = 0;
const nextEmail = () => `ana${++emailCounter}@example.com`;

describe.each([
  ['memoryAdapter', memoryHarness],
  ['drizzleAdapter + PGlite', pgliteHarness],
] as const)('Better Auth (%s)', (_label, makeHarness) => {
  it('sign-in anônimo cria usuário isAnonymous e cookie de sessão HttpOnly/SameSite', async () => {
    const { auth } = await makeHarness();
    const { res, cookie } = await signInAnonymous(auth);

    const setCookie = res.headers.getSetCookie().find((c) => c.includes('session_token='));
    expect(setCookie).toBeDefined();
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);

    const user = await readSessionUser(auth, sessionHeaders(cookie));
    expect(user).toEqual({ userId: expect.any(String), isAnonymous: true, name: 'Convidado' });
  });

  it('sign-up email/senha a partir da sessão anônima chama onGuestLinked UMA vez com os ids certos', async () => {
    const h = await makeHarness();
    const anon = await signInAnonymous(h.auth);

    const res = await signUp(h.auth, nextEmail(), anon.cookie);
    expect(res.status).toBe(200);
    const linked = await readSessionUser(h.auth, sessionHeaders(cookieHeader(res)));
    expect(linked).toMatchObject({ isAnonymous: false, name: 'Ana Xadrez' });
    expect(linked!.userId).not.toBe(anon.userId);

    expect(h.onGuestLinked).toHaveBeenCalledTimes(1);
    expect(h.onGuestLinked).toHaveBeenCalledWith({
      fromUserId: anon.userId,
      toUserId: linked!.userId,
      kind: 'sign-up',
    });
    // Depois do merge, o plugin apaga o convidado (e a sessão anônima deixa de valer).
    expect(await h.userExists(anon.userId)).toBe(false);
    expect(await readSessionUser(h.auth, sessionHeaders(anon.cookie))).toBeNull();
  });

  it('sign-in email/senha em conta EXISTENTE a partir da sessão anônima repassa kind "sign-in"', async () => {
    const h = await makeHarness();
    const email = nextEmail();
    const created = await signUp(h.auth, email);
    expect(created.status).toBe(200);
    const account = await readSessionUser(h.auth, sessionHeaders(cookieHeader(created)));
    h.onGuestLinked.mockClear();

    const anon = await signInAnonymous(h.auth);
    const res = await call(h.auth, '/sign-in/email', {
      body: { email, password: PASSWORD },
      cookie: anon.cookie,
    });
    expect(res.status).toBe(200);

    expect(h.onGuestLinked).toHaveBeenCalledTimes(1);
    expect(h.onGuestLinked).toHaveBeenCalledWith({
      fromUserId: anon.userId,
      toUserId: account!.userId,
      kind: 'sign-in',
    });
    expect(await h.userExists(anon.userId)).toBe(false);
  });

  it('sign-up sem sessão anônima NÃO chama onGuestLinked', async () => {
    const h = await makeHarness();
    const res = await signUp(h.auth, nextEmail());
    expect(res.status).toBe(200);
    expect(h.onGuestLinked).not.toHaveBeenCalled();
  });

  it('se onGuestLinked falhar, o convidado NÃO é apagado (progresso preservado)', async () => {
    const h = await makeHarness(async () => {
      throw new Error('falha simulada na migração');
    });
    const anon = await signInAnonymous(h.auth);
    const res = await signUp(h.auth, nextEmail(), anon.cookie);
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(h.onGuestLinked).toHaveBeenCalledTimes(1);
    expect(await h.userExists(anon.userId)).toBe(true);
  });

  it('sem cookie => null', async () => {
    const { auth } = await makeHarness();
    expect(await readSessionUser(auth, new Headers())).toBeNull();
  });

  it('cookie adulterado (assinatura ou token trocados) => null', async () => {
    const { auth } = await makeHarness();
    const { cookie } = await signInAnonymous(auth);
    const [name, value] = cookie.split(';')[0]!.split('=') as [string, string];
    const decoded = decodeURIComponent(value);
    const [token, signature] = decoded.split('.') as [string, string];

    const flip = (s: string) => (s[0] === 'A' ? 'B' : 'A') + s.slice(1);
    const badSig = `${name}=${encodeURIComponent(`${token}.${flip(signature)}`)}`;
    const badToken = `${name}=${encodeURIComponent(`${flip(token)}.${signature}`)}`;
    const unsigned = `${name}=${encodeURIComponent(token)}`;

    expect(await readSessionUser(auth, sessionHeaders(badSig))).toBeNull();
    expect(await readSessionUser(auth, sessionHeaders(badToken))).toBeNull();
    expect(await readSessionUser(auth, sessionHeaders(unsigned))).toBeNull();
  });

  it('cookie assinado com OUTRO segredo => null', async () => {
    const { auth } = await makeHarness();
    const other = createAuth({
      db: null,
      secret: 'outro-segredo-totalmente-diferente-com-32+chars',
      baseURL: BASE_URL,
      onGuestLinked: async () => undefined,
    });
    const { cookie } = await signInAnonymous(other);
    expect(await readSessionUser(auth, sessionHeaders(cookie))).toBeNull();
  });

  it('sign-out revoga a sessão: o cookie antigo deixa de valer', async () => {
    const { auth } = await makeHarness();
    const { cookie } = await signInAnonymous(auth);
    const res = await call(auth, '/sign-out', { cookie });
    expect(res.status).toBe(200);
    expect(await readSessionUser(auth, sessionHeaders(cookie))).toBeNull();
  });

  it('senha < 8 caracteres é rejeitada (400)', async () => {
    const { auth } = await makeHarness();
    const res = await signUp(auth, nextEmail(), undefined, '1234567');
    expect(res.status).toBe(400);
  });

  it('senha é guardada como hash e nunca aparece na resposta', async () => {
    const h = await makeHarness();
    const res = await signUp(h.auth, nextEmail());
    const body = await res.text();
    expect(body).not.toContain(PASSWORD);
    expect(body).not.toMatch(/"password"/);
    const user = await readSessionUser(h.auth, sessionHeaders(cookieHeader(res)));
    const stored = await h.storedPassword(user!.userId);
    expect(stored).toBeTruthy();
    expect(stored).not.toBe(PASSWORD);
    expect(stored).not.toContain(PASSWORD);
  });

  it('brute force em /sign-in/email: 4a tentativa do mesmo IP em 10 s => 429', async () => {
    const { auth } = await makeHarness();
    const email = nextEmail();
    await signUp(auth, email);
    const ip = nextIp();
    const statuses: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      const res = await call(auth, '/sign-in/email', {
        body: { email, password: `errada-${i}-xyz` },
        ip,
      });
      statuses.push(res.status);
    }
    expect(statuses.slice(0, 3).every((s) => s === 401)).toBe(true);
    expect(statuses[3]).toBe(429);
  });

  it('sign-in anônimo tem regra própria mais folgada: 10 por IP em 60 s, a 11a => 429', async () => {
    const { auth } = await makeHarness();
    const ip = nextIp();
    const statuses: number[] = [];
    for (let i = 0; i < 11; i += 1) {
      statuses.push((await call(auth, '/sign-in/anonymous', { ip })).status);
    }
    expect(statuses.slice(0, 10)).toEqual(Array(10).fill(200));
    expect(statuses[10]).toBe(429);
  });

  describe('nome exibido (databaseHooks user.create/update.before)', () => {
    async function signUpNamed(auth: AzureAuth, name: unknown) {
      return call(auth, '/sign-up/email', {
        body: { email: nextEmail(), password: PASSWORD, name },
      });
    }

    it('apara e colapsa espaços (e remove caracteres invisíveis) antes de gravar', async () => {
      const { auth } = await makeHarness();
      const res = await signUpNamed(auth, '  Ana \t  Maria​  ');
      expect(res.status).toBe(200);
      const user = await readSessionUser(auth, sessionHeaders(cookieHeader(res)));
      expect(user?.name).toBe('Ana Maria');
    });

    it('aceita exatamente 30 caracteres', async () => {
      const { auth } = await makeHarness();
      const name = 'a'.repeat(30);
      const res = await signUpNamed(auth, name);
      expect(res.status).toBe(200);
      const user = await readSessionUser(auth, sessionHeaders(cookieHeader(res)));
      expect(user?.name).toBe(name);
    });

    it.each([
      ['31 caracteres', 'a'.repeat(31), /no máximo 30 caracteres/],
      ['só espaços', '   ', /Informe um nome/],
      ['"Convidado"', 'Convidado', /reservado/],
      ['"  convidado  "', '  convidado  ', /reservado/],
      ['"C0nvidad0"', 'C0nvidad0', /reservado/],
      ['"Convidádo"', 'Convidádo', /reservado/],
      ['"Convi dado"', 'Convi dado', /reservado/],
      ['"Convidado 123"', 'Convidado 123', /reservado/],
      ['"Convidado" com C cirílico (U+0421)', '\u0421onvidado', /reservado/],
    ])('sign-up com nome %s => 400 com mensagem em pt-BR', async (_label, name, message) => {
      const h = await makeHarness();
      const res = await signUpNamed(h.auth, name);
      expect(res.status).toBe(400);
      const body = (await res.json()) as { message?: string };
      expect(body.message).toMatch(message);
    });

    it('update-user aplica as mesmas regras (rejeita "Convidado" e > 30; normaliza válido)', async () => {
      const { auth } = await makeHarness();
      const res = await signUpNamed(auth, 'Bia');
      const cookie = cookieHeader(res);

      const imitation = await call(auth, '/update-user', { body: { name: 'Convidado' }, cookie });
      expect(imitation.status).toBe(400);
      const tooLong = await call(auth, '/update-user', { body: { name: 'b'.repeat(31) }, cookie });
      expect(tooLong.status).toBe(400);
      expect((await readSessionUser(auth, sessionHeaders(cookie)))?.name).toBe('Bia');

      const ok = await call(auth, '/update-user', { body: { name: '  Bia   Lima ' }, cookie });
      expect(ok.status).toBe(200);
      expect((await readSessionUser(auth, sessionHeaders(cookie)))?.name).toBe('Bia Lima');
    });
  });

  it('POST com Origin não confiável é recusado (CSRF)', async () => {
    const { auth } = await makeHarness();
    const { cookie } = await signInAnonymous(auth);
    const res = await auth.handler(
      new Request(`${BASE_URL}/api/auth/sign-out`, {
        method: 'POST',
        headers: {
          origin: 'https://evil.example',
          cookie,
          'content-type': 'application/json',
          'x-forwarded-for': nextIp(),
        },
        body: '{}',
      })
    );
    expect(res.status).toBe(403);
    expect(await readSessionUser(auth, sessionHeaders(cookie))).not.toBeNull();
  });
});

describe('IP do cliente para rate limit (advanced.ipAddress configurável)', () => {
  function authWith(ipAddress: { headers?: string[]; trustedProxies?: string[] }) {
    return createAuth({
      db: null,
      secret: SECRET,
      baseURL: BASE_URL,
      onGuestLinked: async () => undefined,
      memoryStore: {},
      ipAddress,
    });
  }

  async function failedSignIns(auth: AzureAuth, headersFor: (i: number) => Record<string, string>) {
    const statuses: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      const res = await auth.handler(
        new Request(`${BASE_URL}/api/auth/sign-in/email`, {
          method: 'POST',
          headers: { origin: BASE_URL, 'content-type': 'application/json', ...headersFor(i) },
          body: JSON.stringify({ email: nextEmail(), password: 'errada-xyz-123' }),
        })
      );
      statuses.push(res.status);
    }
    return statuses;
  }

  it('header confiável configurado (ex.: cf-connecting-ip): x-forwarded-for forjado não escapa do limite', async () => {
    const auth = authWith({ headers: ['cf-connecting-ip'] });
    const real = '198.51.100.10';
    const statuses = await failedSignIns(auth, (i) => ({
      'cf-connecting-ip': real,
      'x-forwarded-for': `203.0.113.${i + 1}`,
    }));
    expect(statuses[3]).toBe(429);
  });

  it('trustedProxies: a cadeia é lida da direita; o IP forjado à esquerda não muda o balde', async () => {
    const auth = authWith({ trustedProxies: ['10.20.30.40'] });
    const real = '192.0.2.10';
    const statuses = await failedSignIns(auth, (i) => ({
      'x-forwarded-for': `203.0.113.${100 + i}, ${real}, 10.20.30.40`,
    }));
    expect(statuses[3]).toBe(429);
    // Outro cliente atrás do MESMO proxy tem balde próprio (não cai num balde global).
    const other = '192.0.2.11';
    const [first] = await failedSignIns(auth, () => ({
      'x-forwarded-for': `${other}, 10.20.30.40`,
    }));
    expect(first).toBe(401);
  });
});

describe('integridade no Postgres (PGlite + migrations reais)', () => {
  async function insertUser(db: Db, id: string, name: string, isAnonymous: boolean) {
    await db.insert(schema.users).values({ id, name, email: `${id}@example.com`, isAnonymous });
  }

  it('apagar o usuário remove em cascata os dados de TODAS as tabelas com user_id', async () => {
    const db = pg.db;
    const id = `cascade-${Date.now()}`;
    await insertUser(db, id, 'Bia', false);
    await db.insert(schema.userGamificationProfiles).values({ userId: id, heartsUpdatedAtMs: 0 });
    await db
      .insert(schema.userTrailProgress)
      .values({ userId: id, lessonId: 'l1', bestAccuracy: 90 });
    await db.insert(schema.userSkippedUnits).values({ userId: id, unitId: 'u1' });
    await db.insert(schema.userTrailState).values({ userId: id, lastPlayedLessonId: 'l1' });
    await db.insert(schema.userInventoryItems).values({ userId: id, itemId: 'streak_freeze' });
    await db
      .insert(schema.gamificationEvents)
      .values({ userId: id, idempotencyKey: 'k', eventType: 't', payloadHash: 'h' });
    const league = new DrizzleLeagueRepository(db);
    const cohort = await league.findOrCreateOpenCohort('2026-W49', 'peao', id, 0);
    await league.addWeeklyXp(cohort.cohortId, id, 5, 0, 'xp-1');

    const tables = [
      'user_gamification_profiles',
      'user_trail_progress',
      'user_skipped_units',
      'user_trail_state',
      'user_inventory_items',
      'gamification_events',
      'league_memberships',
      'league_xp_events',
    ];
    const count = async (table: string) => {
      const res = await db.execute<{ n: number }>(
        sql`select count(*)::int as n from ${sql.identifier(table)} where user_id = ${id}`
      );
      return Number((res as unknown as { rows: { n: number }[] }).rows[0]!.n);
    };
    for (const t of tables) expect(await count(t), t).toBe(1);

    await db.delete(schema.users).where(eq(schema.users.id, id));
    for (const t of tables) expect(await count(t), t).toBe(0);
  });

  it('user_id sem usuário correspondente é rejeitado (FK)', async () => {
    await expect(
      pg.db
        .insert(schema.userGamificationProfiles)
        .values({ userId: 'nao-existe', heartsUpdatedAtMs: 0 })
    ).rejects.toThrow();
  });

  it('displayName da liga: users.name para conta; "Convidado" para anônimo/nome vazio; nunca o userId', async () => {
    const db = pg.db;
    const suffix = Date.now();
    const members = [
      { id: `liga-ana-${suffix}`, name: '  Ana  ', anon: false, expected: 'Ana' },
      { id: `liga-anon-${suffix}`, name: 'Fulano', anon: true, expected: 'Convidado' },
      { id: `liga-vazio-${suffix}`, name: '   ', anon: false, expected: 'Convidado' },
    ];
    const league = new DrizzleLeagueRepository(db);
    let cohortId = '';
    for (const m of members) {
      await insertUser(db, m.id, m.name, m.anon);
      cohortId = (await league.findOrCreateOpenCohort('2026-W50', 'torre', m.id, 0)).cohortId;
    }
    const entries = await league.listCohortEntries(cohortId);
    for (const m of members) {
      const entry = entries.find((e) => e.userId === m.id);
      expect(entry?.displayName, m.id).toBe(m.expected);
    }
    for (const e of entries) {
      expect(e.displayName).not.toBe(e.userId);
      expect(e.displayName).not.toContain(e.userId);
    }
  });
});

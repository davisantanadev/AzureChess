// @vitest-environment node
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDrizzleRepositories } from '@/adapters/db-drizzle-postgres';
import type { Db } from '@/adapters/db-drizzle-postgres/client';
import * as schema from '@/adapters/db-drizzle-postgres/schema';
import { loadTrailCatalog } from '@/adapters/content/fs-curriculum-repository';
import { getIsoWeekKey } from '@/core';
import { createMigratedPglite, type TestDb } from '../db/pglite-db';

/**
 * Ponta a ponta do convidado -> conta, SEM mocks de auth nem de casos de uso:
 * rotas reais (`/api/auth/[...all]`, `/api/lessons/complete`) -> `getAuth()` real (Better Auth +
 * drizzleAdapter) -> hook `onLinkAccount` -> `onGuestLinked` REAL do container ->
 * `migrateGuestProgress` -> repositórios Drizzle reais sobre PGlite com as migrations REAIS.
 *
 * Única costura: `getDatabase()` devolve o banco PGlite do teste (o container e o auth leem o
 * banco SÓ por essa função; não há outra porta de injeção).
 */
const holder = vi.hoisted(() => ({ db: null as Db | null }));
vi.mock('@/app/_server/db', () => ({ getDatabase: () => holder.db }));

const BASE_URL = 'http://localhost:3000';
const SECRET = 'segredo-de-teste-fixo-com-mais-de-32-caracteres!!';
const PASSWORD = 'senha-forte-123';

let ipSeq = 0;
let keySeq = 0;
let emailSeq = 0;
const nextEmail = () => `e2e${++emailSeq}-${Date.now()}@example.com`;

function request(path: string, body: unknown, cookie?: string, extra: HeadersInit = {}): Request {
  ipSeq += 1;
  const headers = new Headers({
    origin: BASE_URL,
    'content-type': 'application/json',
    'x-forwarded-for': `10.77.${Math.floor(ipSeq / 250)}.${ipSeq % 250}`,
    ...Object.fromEntries(new Headers(extra)),
  });
  if (cookie) headers.set('cookie', cookie);
  return new Request(`${BASE_URL}${path}`, {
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

async function routes() {
  const authRoute = await import('@/app/api/auth/[...all]/route');
  const lessonRoute = await import('@/app/api/lessons/complete/route');
  const session = await import('@/app/_server/session');
  const container = await import('@/app/_server/container');
  return { authRoute, lessonRoute, session, container };
}

type Routes = Awaited<ReturnType<typeof routes>>;

async function signInAnonymous(r: Routes) {
  const res = await r.authRoute.POST(request('/api/auth/sign-in/anonymous', {}));
  expect(res.status).toBe(200);
  const cookie = cookieOf(res);
  const user = await r.session.getSessionUser(new Headers({ cookie }));
  expect(user?.isAnonymous).toBe(true);
  return { cookie, userId: user!.userId };
}

async function completeLesson(r: Routes, cookie: string, lessonId: string) {
  const res = await r.lessonRoute.POST(
    request('/api/lessons/complete', { lessonId, mode: 'lesson', accuracyPercent: 100 }, cookie, {
      'idempotency-key': `e2e-lesson-${++keySeq}`,
    })
  );
  expect(res.status, await res.clone().text()).toBe(200);
}

async function signUp(r: Routes, email: string, cookie?: string) {
  return r.authRoute.POST(
    request('/api/auth/sign-up/email', { email, password: PASSWORD, name: 'Ana Xadrez' }, cookie)
  );
}

const firstLessons = () =>
  loadTrailCatalog()
    .flatMap((s) => s.units.flatMap((u) => u.lessons.map((l) => l.lesson_id)))
    .slice(0, 2) as [string, string];

beforeEach(() => {
  vi.stubEnv('BETTER_AUTH_SECRET', SECRET);
  vi.stubEnv('BETTER_AUTH_URL', BASE_URL);
});

describe('convidado -> conta (PGlite + migrations reais + container real)', () => {
  let pg: TestDb;

  beforeAll(async () => {
    pg = await createMigratedPglite();
    holder.db = pg.db;
  }, 60_000);

  afterAll(async () => {
    holder.db = null;
    (await import('@/app/_server/auth')).resetAuthForTests();
    await pg.close();
  });

  const repos = () => createDrizzleRepositories(pg.db);
  const userRow = async (id: string) =>
    (await pg.db.select().from(schema.users).where(eq(schema.users.id, id)))[0] ?? null;

  it('sign-up: XP, gemas e trilha do convidado vão para a conta; convidado apagado em cascata; repetir não duplica', async () => {
    const r = await routes();
    const [lessonId] = firstLessons();
    const guest = await signInAnonymous(r);
    await completeLesson(r, guest.cookie, lessonId);

    const guestProfile = await repos().gamification.getProfile(guest.userId);
    expect(guestProfile?.xpTotal).toBeGreaterThan(0);

    const res = await signUp(r, nextEmail(), guest.cookie);
    expect(res.status, await res.clone().text()).toBe(200);
    const account = await r.session.getSessionUser(new Headers({ cookie: cookieOf(res) }));
    expect(account).toMatchObject({ isAnonymous: false, name: 'Ana Xadrez' });
    expect(account!.userId).not.toBe(guest.userId);

    const migrated = await repos().gamification.getProfile(account!.userId);
    expect(migrated?.xpTotal).toBe(guestProfile!.xpTotal);
    expect(migrated?.gems).toBe(guestProfile!.gems);
    const trail = await repos().trail.getSnapshot(account!.userId);
    expect(trail.completedLessonIds).toContain(lessonId);

    // Convidado apagado pelo plugin => cascade leva perfil, trilha e sessões.
    expect(await userRow(guest.userId)).toBeNull();
    expect(await repos().gamification.getProfile(guest.userId)).toBeNull();
    expect((await repos().trail.getSnapshot(guest.userId)).completedLessonIds).toEqual([]);
    expect(await r.session.getSessionUser(new Headers({ cookie: guest.cookie }))).toBeNull();

    // Repetir a ligação (retry do hook) não duplica XP/gemas.
    await r.container.onGuestLinked({
      fromUserId: guest.userId,
      toUserId: account!.userId,
      kind: 'sign-up',
    });
    const again = await repos().gamification.getProfile(account!.userId);
    expect(again?.xpTotal).toBe(guestProfile!.xpTotal);
    expect(again?.gems).toBe(guestProfile!.gems);
  });

  it('sign-in em conta EXISTENTE a partir do convidado migra SÓ a trilha (sem XP/gemas)', async () => {
    const r = await routes();
    const [lessonA, lessonB] = firstLessons();
    const email = nextEmail();

    const created = await signUp(r, email);
    expect(created.status).toBe(200);
    const accountCookie = cookieOf(created);
    const account = await r.session.getSessionUser(new Headers({ cookie: accountCookie }));
    await completeLesson(r, accountCookie, lessonA);
    const before = await repos().gamification.getProfile(account!.userId);

    const guest = await signInAnonymous(r);
    // RN07: o convidado precisa concluir a lição A antes de a B ficar disponível.
    await completeLesson(r, guest.cookie, lessonA);
    await completeLesson(r, guest.cookie, lessonB);
    const guestProfile = await repos().gamification.getProfile(guest.userId);
    expect(guestProfile?.xpTotal).toBeGreaterThan(0);

    const res = await r.authRoute.POST(
      request('/api/auth/sign-in/email', { email, password: PASSWORD }, guest.cookie)
    );
    expect(res.status, await res.clone().text()).toBe(200);
    const signedIn = await r.session.getSessionUser(new Headers({ cookie: cookieOf(res) }));
    expect(signedIn?.userId).toBe(account!.userId);

    const after = await repos().gamification.getProfile(account!.userId);
    expect(after?.xpTotal).toBe(before!.xpTotal);
    expect(after?.gems).toBe(before!.gems);
    const trail = await repos().trail.getSnapshot(account!.userId);
    expect(trail.completedLessonIds).toEqual(expect.arrayContaining([lessonA, lessonB]));
    expect(await userRow(guest.userId)).toBeNull();
  });
});

describe('modo sem banco (memoryAdapter + repositórios em memória do container)', () => {
  beforeAll(async () => {
    holder.db = null;
    (await import('@/app/_server/auth')).resetAuthForTests();
  });

  it('liga: convidado aparece como "Convidado", nunca como o userId', async () => {
    const r = await routes();
    const [lessonId] = firstLessons();
    const guest = await signInAnonymous(r);
    await completeLesson(r, guest.cookie, lessonId);

    const { league } = r.container.getAppServices();
    const cohort = await league.findUserCohort(getIsoWeekKey(Date.now()), guest.userId);
    expect(cohort).not.toBeNull();
    const entries = await league.listCohortEntries(cohort!.cohortId);
    const mine = entries.find((e) => e.userId === guest.userId);
    expect(mine?.displayName).toBe('Convidado');
    for (const e of entries) expect(e.displayName).not.toContain(e.userId);
  });
});

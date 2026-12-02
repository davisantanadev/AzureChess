import { describe, expect, it, vi } from 'vitest';
import {
  createCompleteLessonHandler,
  createCurrentLeagueHandler,
  createEquipHandler,
  createMigrateGuestHandler,
  createMistakeHandler,
  createProfileHandler,
  createPurchaseHandler,
  createShopHandler,
} from '@/app/_server/api-handlers';
import type { ApiDeps, ApiHandler } from '@/app/_server/api-http';
import { makeWorld } from '../../core/gamification/use-cases/support';

function setup() {
  const world = makeWorld();
  const deps: ApiDeps = {
    getSessionUser: async (headers) => {
      const id = headers.get('x-test-user');
      return id ? { userId: id, isAnonymous: true, name: null } : null;
    },
    getServices: () => world.deps,
  };
  return { world, deps };
}

let keySeq = 0;
function call(
  handler: ApiHandler,
  options: {
    user?: string | null;
    method?: 'GET' | 'POST';
    body?: unknown;
    key?: string | null;
    rawBody?: string;
    contentType?: string;
    origin?: string;
  } = {}
): Promise<Response> {
  const headers = new Headers();
  if (options.user !== null) headers.set('x-test-user', options.user ?? 'u1');
  if (options.origin !== undefined) headers.set('origin', options.origin);
  const method = options.method ?? 'POST';
  if (method === 'POST' && options.key !== null) {
    keySeq += 1;
    headers.set('idempotency-key', options.key ?? `test-key-${keySeq}`);
  }
  const hasBody =
    method === 'POST' && (options.body !== undefined || options.rawBody !== undefined);
  if (hasBody) headers.set('content-type', options.contentType ?? 'application/json');
  return Promise.resolve(
    handler(
      new Request('http://localhost/api/x', {
        method,
        headers,
        ...(hasBody ? { body: options.rawBody ?? JSON.stringify(options.body) } : {}),
      })
    )
  );
}

const lessonBody = { lessonId: 'lesson_01', mode: 'lesson', accuracyPercent: 90 };

describe('401 sem sessão em todas as rotas', () => {
  it.each([
    ['profile', createProfileHandler, 'GET'],
    ['migrate-guest', createMigrateGuestHandler, 'POST'],
    ['complete', createCompleteLessonHandler, 'POST'],
    ['mistake', createMistakeHandler, 'POST'],
    ['shop', createShopHandler, 'GET'],
    ['purchase', createPurchaseHandler, 'POST'],
    ['equip', createEquipHandler, 'POST'],
    ['league', createCurrentLeagueHandler, 'GET'],
  ] as const)('%s', async (_name, factory, method) => {
    const { deps } = setup();
    const res = await call(factory(deps), { user: null, method, body: {} });
    expect(res.status).toBe(401);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('content-type')).toContain('application/json');
    expect((await res.json()).error.code).toBe('UNAUTHENTICATED');
  });
});

describe('POST /api/lessons/complete', () => {
  it('200 com recompensa, liga e Cache-Control: no-store', async () => {
    const { deps } = setup();
    const res = await call(createCompleteLessonHandler(deps), { body: lessonBody });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const json = await res.json();
    expect(json).toMatchObject({
      xpAwarded: 25,
      gemsAwarded: 5,
      streak: { count: 1, extended: true },
      league: { tier: 'peao', rank: 1 },
    });
  });

  it('400 em payload inválido, mensagens pt-BR', async () => {
    const { deps } = setup();
    const handler = createCompleteLessonHandler(deps);
    const bad = await call(handler, { body: { lessonId: 'x', mode: 'zzz', accuracyPercent: 120 } });
    expect(bad.status).toBe(400);
    const json = await bad.json();
    expect(json.error.code).toBe('INVALID_REQUEST');
    const messages = json.error.issues.map((i: { message: string }) => i.message).join(' ');
    expect(messages).toContain('mode deve ser');
    expect(messages).toContain('accuracyPercent deve estar entre 0 e 100');

    const missing = await call(handler, { body: {} });
    expect(missing.status).toBe(400);
    const notJson = await call(handler, { rawBody: '{oops' });
    expect(notJson.status).toBe(400);
    expect((await notJson.json()).error.code).toBe('INVALID_JSON');
    const wrongType = await call(handler, { body: lessonBody, contentType: 'text/plain' });
    expect(wrongType.status).toBe(415);
    const tooBig = await call(handler, { rawBody: JSON.stringify({ pad: 'x'.repeat(20_000) }) });
    expect(tooBig.status).toBe(413);
  });

  it('400 em placement sem sectionId', async () => {
    const { deps } = setup();
    const res = await call(createCompleteLessonHandler(deps), {
      body: { lessonId: 'placement_sec_02', mode: 'placement', accuracyPercent: 90 },
    });
    expect(res.status).toBe(400);
  });

  it.each(['userId', 'xp', 'gems', 'isPremium', 'xpAwarded'])(
    'anti-IDOR/mass-assignment: rejeita o campo "%s" no corpo',
    async (field) => {
      const { deps, world } = setup();
      const res = await call(createCompleteLessonHandler(deps), {
        body: { ...lessonBody, [field]: field === 'userId' ? 'vitima' : 999 },
      });
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(JSON.stringify(json)).toContain(field);
      expect(await world.repos.gamification.getProfile('vitima')).toBeNull();
      expect(await world.repos.gamification.getProfile('u1')).toBeNull();
    }
  );

  it('400 sem Idempotency-Key e com chave em formato inválido', async () => {
    const { deps } = setup();
    const handler = createCompleteLessonHandler(deps);
    const none = await call(handler, { body: lessonBody, key: null });
    expect(none.status).toBe(400);
    expect((await none.json()).error.code).toBe('IDEMPOTENCY_KEY_REQUIRED');
    const bad = await call(handler, { body: lessonBody, key: 'curta' });
    expect(bad.status).toBe(400);
    const clash = await call(handler, {
      body: { ...lessonBody, idempotencyKey: 'chave-do-corpo-1' },
      key: 'chave-do-header-1',
    });
    expect(clash.status).toBe(400);
  });

  it('aceita a chave no campo idempotencyKey do corpo (alias)', async () => {
    const { deps } = setup();
    const res = await call(createCompleteLessonHandler(deps), {
      body: { ...lessonBody, idempotencyKey: 'chave-do-corpo-1' },
      key: null,
    });
    expect(res.status).toBe(200);
  });

  it('idempotência: mesma chave 2x => mesmo corpo; XP e liga somados uma vez', async () => {
    const { deps, world } = setup();
    const handler = createCompleteLessonHandler(deps);
    const a = await call(handler, { body: lessonBody, key: 'idem-key-0001' });
    const b = await call(handler, { body: lessonBody, key: 'idem-key-0001' });
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(b.headers.get('idempotent-replayed')).toBe('true');
    expect(await b.json()).toEqual(await a.json());
    expect((await world.repos.gamification.getProfile('u1'))?.xpTotal).toBe(25);

    const league = await call(createCurrentLeagueHandler(deps), { method: 'GET' });
    const view = await league.json();
    expect(view.standings).toHaveLength(1);
    expect(view.standings[0].weeklyXp).toBe(25);
  });

  it('ordem das chaves no corpo não altera o hash (mesma requisição canônica)', async () => {
    const { deps } = setup();
    const handler = createCompleteLessonHandler(deps);
    const a = await call(handler, { body: lessonBody, key: 'idem-key-0002' });
    const reordered = { accuracyPercent: 90, mode: 'lesson', lessonId: 'lesson_01' };
    const b = await call(handler, { body: reordered, key: 'idem-key-0002' });
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
  });

  it('409 quando a chave é reutilizada com conteúdo diferente', async () => {
    const { deps, world } = setup();
    const handler = createCompleteLessonHandler(deps);
    await call(handler, { body: lessonBody, key: 'idem-key-0003' });
    const res = await call(handler, {
      body: { ...lessonBody, accuracyPercent: 50 },
      key: 'idem-key-0003',
    });
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe('IDEMPOTENCY_CONFLICT');
    expect((await world.repos.gamification.getProfile('u1'))?.xpTotal).toBe(25);
  });

  it('422 com código para lição inexistente', async () => {
    const { deps } = setup();
    const res = await call(createCompleteLessonHandler(deps), {
      body: { ...lessonBody, lessonId: 'nao_existe' },
    });
    expect(res.status).toBe(422);
    expect((await res.json()).error.code).toBe('UNKNOWN_LESSON');
  });

  it('500 genérico, sem stack, mensagem interna nem ids', async () => {
    const { deps, world } = setup();
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(world.repos.gamification, 'createProfileIfMissing').mockRejectedValue(
      new Error('falha com userId=u1 em tabela secreta')
    );
    const res = await call(createCompleteLessonHandler(deps), { body: lessonBody });
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(text).not.toContain('u1');
    expect(text).not.toContain('secreta');
    expect(text).not.toContain('stack');
    expect(JSON.stringify(spy.mock.calls)).not.toContain('secreta');
  });

  it('anti-IDOR: o progresso de A nunca altera o de B', async () => {
    const { deps, world } = setup();
    const handler = createCompleteLessonHandler(deps);
    await call(handler, { user: 'A', body: lessonBody, key: 'shared-key-001' });
    expect(await world.repos.gamification.getProfile('B')).toBeNull();
    // mesma chave de outro usuário não colide (escopo por usuário)
    const b = await call(handler, { user: 'B', body: lessonBody, key: 'shared-key-001' });
    expect(b.status).toBe(200);
    expect((await world.repos.gamification.getProfile('A'))?.xpTotal).toBe(25);
    expect((await world.repos.gamification.getProfile('B'))?.xpTotal).toBe(25);
  });
});

describe('POST /api/lessons/mistake', () => {
  it('consome coração e esgota com 422 NO_HEARTS', async () => {
    const { deps } = setup();
    const mistake = createMistakeHandler(deps);
    for (let hearts = 4; hearts >= 0; hearts--) {
      const res = await call(mistake, {});
      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ hearts, maxHearts: 5, isPremium: false });
    }
    const empty = await call(mistake, {});
    expect(empty.status).toBe(422);
    expect((await empty.json()).error.code).toBe('NO_HEARTS');
  });

  it('mesma chave não consome duas vezes; corpo com campos extras é 400', async () => {
    const { deps } = setup();
    const mistake = createMistakeHandler(deps);
    const a = await call(mistake, { key: 'mistake-key-01' });
    const b = await call(mistake, { key: 'mistake-key-01' });
    expect((await b.json()).hearts).toBe((await a.json()).hearts);
    const profile = await call(createProfileHandler(deps), { method: 'GET' });
    expect((await profile.json()).hearts).toBe(4);
    const extra = await call(mistake, { body: { userId: 'x' } });
    expect(extra.status).toBe(400);
  });
});

describe('loja', () => {
  it('GET /api/shop lista catálogo; compra sem gemas é 422; tema não possuído é 422', async () => {
    const { deps } = setup();
    const shop = await call(createShopHandler(deps), { method: 'GET' });
    expect(shop.status).toBe(200);
    const json = await shop.json();
    expect(json.items).toHaveLength(5);
    expect(json).toMatchObject({ gems: 0, equippedBoardTheme: 'azure_slate', ownedItemIds: [] });

    const poor = await call(createPurchaseHandler(deps), {
      body: { itemId: 'board_theme_emerald' },
    });
    expect(poor.status).toBe(422);
    expect((await poor.json()).error.code).toBe('INSUFFICIENT_GEMS');

    const notOwned = await call(createEquipHandler(deps), {
      body: { themeId: 'board_theme_emerald' },
    });
    expect(notOwned.status).toBe(422);
    expect((await notOwned.json()).error.code).toBe('NOT_OWNED');
    const invalid = await call(createPurchaseHandler(deps), { body: { itemId: 'ouro_infinito' } });
    expect(invalid.status).toBe(400);
    const injected = await call(createPurchaseHandler(deps), {
      body: { itemId: 'streak_freeze', userId: 'B', price: 0 },
    });
    expect(injected.status).toBe(400);
  });

  it('compra e equipa tema com gemas ganhas no servidor', async () => {
    const { deps, world } = setup();
    await world.repos.gamification.createProfileIfMissing('u1', {
      xpTotal: 0,
      gems: 0,
      hearts: 5,
      heartsUpdatedAtMs: world.clock.now,
      isPremium: false,
      streakCount: 0,
      streakLastActivityDate: null,
      streakTimezone: 'America/Sao_Paulo',
      streakFreezes: 0,
      equippedBoardTheme: 'azure_slate',
      leagueTier: 'peao',
      leagueWeekKey: null,
    });
    await world.repos.gamification.applyEconomicEvent('u1', {
      idempotencyKey: 'seed-gems-0001',
      eventType: 'test_seed',
      payloadHash: 's',
      mutate: (p) => ({ profile: { ...p, gems: 400 } }),
    });
    const buy = await call(createPurchaseHandler(deps), {
      body: { itemId: 'board_theme_emerald' },
      key: 'buy-key-000001',
    });
    expect(buy.status).toBe(200);
    expect(await buy.json()).toMatchObject({ gems: 100, ownedItemIds: ['board_theme_emerald'] });
    const replay = await call(createPurchaseHandler(deps), {
      body: { itemId: 'board_theme_emerald' },
      key: 'buy-key-000001',
    });
    expect(replay.status).toBe(200);
    expect((await world.repos.gamification.getProfile('u1'))?.gems).toBe(100);

    const equip = await call(createEquipHandler(deps), {
      body: { themeId: 'board_theme_emerald' },
    });
    expect(equip.status).toBe(200);
    expect(await equip.json()).toEqual({ equippedBoardTheme: 'board_theme_emerald' });
    const profile = await (await call(createProfileHandler(deps), { method: 'GET' })).json();
    expect(profile).toMatchObject({
      equippedBoardTheme: 'board_theme_emerald',
      ownedItemIds: ['board_theme_emerald'],
    });
  });
});

describe('GET /api/leagues/current', () => {
  it('31 usuários: no máximo 30 por coorte e nenhum userId alheio na resposta', async () => {
    const { deps } = setup();
    const complete = createCompleteLessonHandler(deps);
    const league = createCurrentLeagueHandler(deps);
    const users = Array.from({ length: 31 }, (_, i) => `usuario-${String(i).padStart(2, '0')}`);
    for (const user of users) {
      const res = await call(complete, { user, body: lessonBody });
      expect(res.status).toBe(200);
    }
    const res = await call(league, { user: users[0]!, method: 'GET' });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.standings).toHaveLength(30);
    const raw = JSON.stringify(json);
    for (const other of users.slice(1)) expect(raw).not.toContain(other);
    expect(json.standings.filter((s: { isCurrentUser: boolean }) => s.isCurrentUser)).toHaveLength(
      1
    );

    const last = await (await call(league, { user: users[30]!, method: 'GET' })).json();
    expect(last.standings).toHaveLength(1);
    expect(last.cohortId).not.toBe(json.cohortId);
  });

  it('ignora userId na query string', async () => {
    const { deps } = setup();
    const res = await createCurrentLeagueHandler(deps)(
      new Request('http://localhost/api/leagues/current?userId=vitima', {
        headers: { 'x-test-user': 'u1' },
      })
    );
    const json = await res.json();
    expect(json.standings).toHaveLength(1);
    expect(json.standings[0].isCurrentUser).toBe(true);
  });
});

describe('POST /api/progress/migrate-guest', () => {
  const snapshot = {
    version: 1,
    completedLessonIds: ['lesson_01', 'lesson_02'],
    skippedUnitIds: [],
    lessonBestAccuracy: { lesson_01: 90, lesson_02: 70 },
  };

  it('importa o snapshot local, é idempotente por conteúdo e não dá XP', async () => {
    const { deps, world } = setup();
    const handler = createMigrateGuestHandler(deps);
    const a = await call(handler, { body: { snapshot }, key: null });
    expect(a.status).toBe(200);
    expect(await a.json()).toEqual({ completedLessonIds: 2 });
    const b = await call(handler, { body: { snapshot }, key: null });
    expect(b.status).toBe(200);
    expect(b.headers.get('idempotent-replayed')).toBe('true');
    expect((await world.repos.trail.getSnapshot('u1')).completedLessonIds).toEqual([
      'lesson_01',
      'lesson_02',
    ]);
    expect((await world.repos.gamification.getProfile('u1'))?.xpTotal).toBe(0);
  });

  it('400 em snapshot inválido ou com userId; nunca aceita usuário de origem', async () => {
    const { deps } = setup();
    const handler = createMigrateGuestHandler(deps);
    expect((await call(handler, { body: { snapshot: { version: 2 } } })).status).toBe(400);
    expect((await call(handler, { body: { snapshot, fromUserId: 'vitima' } })).status).toBe(400);
    expect((await call(handler, { body: { snapshot, userId: 'vitima' } })).status).toBe(400);
    expect((await call(handler, { body: {} })).status).toBe(400);
  });
});

describe('GET /api/gamification/profile', () => {
  it('perfil novo não é gravado e tem corações cheios', async () => {
    const { deps, world } = setup();
    const res = await call(createProfileHandler(deps), { method: 'GET' });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      hearts: 5,
      maxHearts: 5,
      gems: 0,
      streak: { count: 0, freezes: 0, maxFreezes: 2 },
      equippedBoardTheme: 'azure_slate',
    });
    expect(await world.repos.gamification.getProfile('u1')).toBeNull();
  });
});

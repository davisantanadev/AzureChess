import { afterEach, describe, expect, it, vi } from 'vitest';
import * as handlers from '@/app/_server/api-handlers';
import {
  createCompleteLessonHandler,
  createCurrentLeagueHandler,
  createMistakeHandler,
  createProfileHandler,
  createPurchaseHandler,
} from '@/app/_server/api-handlers';
import type { ApiDeps, ApiHandler } from '@/app/_server/api-http';
import { getIsoWeekKey } from '@/core/gamification/league-engine';
import { createDefaultProfile } from '@/core/gamification/use-cases/profile-defaults';
import { makeWorld } from '../../core/gamification/use-cases/support';

/** Regressões de segurança da camada HTTP (chaves, corpo, Origin, rate limit, RN07). */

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
    user?: string;
    method?: 'GET' | 'POST';
    body?: unknown;
    key?: string;
    rawBody?: string;
    origin?: string;
  } = {}
): Promise<Response> {
  const headers = new Headers({ 'x-test-user': options.user ?? 'u1' });
  if (options.origin !== undefined) headers.set('origin', options.origin);
  const method = options.method ?? 'POST';
  if (method === 'POST') {
    keySeq += 1;
    headers.set('idempotency-key', options.key ?? `sec-key-${keySeq}`);
    headers.set('content-type', 'application/json');
  }
  const body =
    options.rawBody ?? (options.body !== undefined ? JSON.stringify(options.body) : '{}');
  return Promise.resolve(
    handler(
      new Request('http://localhost/api/x', {
        method,
        headers,
        ...(method === 'POST' ? { body } : {}),
      })
    )
  );
}

const lessonBody = { lessonId: 'lesson_01', mode: 'lesson', accuracyPercent: 90 };

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('endpoint de coração por prática removido (anti-farm)', () => {
  it('não existe handler nem rota practice-refill', async () => {
    expect('createPracticeRefillHandler' in handlers).toBe(false);
    const route = '@/app/api/gamification/hearts/practice-refill/route';
    await expect(import(/* @vite-ignore */ route)).rejects.toThrow();
  });
});

describe('B1: chaves do cliente não colidem com chaves internas', () => {
  it('ataque: pré-envenenar league-transition:<semana seguinte> não impede o rebaixamento', async () => {
    const { deps, world } = setup();
    const t0 = world.clock.now;
    const week = 7 * 86_400_000;
    const users = [
      ...Array.from({ length: 11 }, (_, i) => `v${String(i).padStart(2, '0')}`),
      'low',
    ];
    for (const userId of users) {
      await world.repos.gamification.createProfileIfMissing(userId, {
        ...createDefaultProfile(t0),
        leagueTier: 'cavalo',
      });
      world.clock.now += 1_000;
      const res = await call(createCompleteLessonHandler(deps), {
        user: userId,
        body: { ...lessonBody, accuracyPercent: userId === 'low' ? 50 : 100 },
      });
      expect(res.status).toBe(200);
    }
    // o atacante (último colocado) usa, como chave do cliente, a chave interna da transição seguinte
    const poisonKey = `league-transition:${getIsoWeekKey(t0 + week)}`;
    const poison = await call(createMistakeHandler(deps), { user: 'low', key: poisonKey });
    expect(poison.status).toBe(200);
    // replay com a MESMA chave do cliente continua funcionando
    const replay = await call(createMistakeHandler(deps), { user: 'low', key: poisonKey });
    expect(replay.headers.get('idempotent-replayed')).toBe('true');

    world.clock.now = t0 + week;
    const res = await call(createCurrentLeagueHandler(deps), { user: 'low', method: 'GET' });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ tier: 'peao' });
    expect((await world.repos.gamification.getProfile('low'))?.leagueTier).toBe('peao');
  });
});

describe('RN07 via HTTP', () => {
  it('422 LESSON_LOCKED para lição bloqueada', async () => {
    const { deps, world } = setup();
    const res = await call(createCompleteLessonHandler(deps), {
      body: { ...lessonBody, lessonId: 'lesson_09' },
    });
    expect(res.status).toBe(422);
    expect((await res.json()).error.code).toBe('LESSON_LOCKED');
    expect((await world.repos.gamification.getProfile('u1'))?.xpTotal ?? 0).toBe(0);
  });
});

describe('corpo: teto de 16 KB medido em BYTES, lido por stream', () => {
  it('413 para corpo multibyte (poucos caracteres, muitos bytes)', async () => {
    const { deps } = setup();
    const rawBody = JSON.stringify({ pad: 'é'.repeat(9_000) }); // ~18 KB em bytes
    expect(rawBody.length).toBeLessThan(16 * 1024);
    const res = await call(createCompleteLessonHandler(deps), { rawBody });
    expect(res.status).toBe(413);
  });

  it('aborta cedo um corpo em stream sem Content-Length', async () => {
    const { deps } = setup();
    let pulled = 0;
    const chunk = new TextEncoder().encode('x'.repeat(8 * 1024));
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        if (pulled > 200) controller.close();
        else controller.enqueue(chunk);
      },
    });
    const res = await createCompleteLessonHandler(deps)(
      new Request('http://localhost/api/x', {
        method: 'POST',
        headers: {
          'x-test-user': 'u1',
          'content-type': 'application/json',
          'idempotency-key': 'stream-key-0001',
        },
        body: stream,
        duplex: 'half',
      } as RequestInit)
    );
    expect(res.status).toBe(413);
    expect(pulled).toBeLessThan(20);
  });
});

describe('CSRF em profundidade: Origin nas mutações', () => {
  it('403 FORBIDDEN_ORIGIN quando o Origin é de outro site', async () => {
    const { deps, world } = setup();
    const res = await call(createCompleteLessonHandler(deps), {
      body: lessonBody,
      origin: 'https://evil.example',
    });
    expect(res.status).toBe(403);
    expect((await res.json()).error.code).toBe('FORBIDDEN_ORIGIN');
    expect(await world.repos.gamification.getProfile('u1')).toBeNull();
  });

  it('aceita o Origin da aplicação e a ausência de Origin (cliente não-browser)', async () => {
    const { deps } = setup();
    const handler = createCompleteLessonHandler(deps);
    const same = await call(handler, { body: lessonBody, origin: 'http://localhost:3000' });
    expect(same.status).toBe(200);
    const none = await call(handler, { body: lessonBody });
    expect(none.status).toBe(200);
  });

  it('usa a origem de BETTER_AUTH_URL quando definida', async () => {
    vi.stubEnv('BETTER_AUTH_URL', 'https://app.azurechess.example/');
    const { deps } = setup();
    const handler = createMistakeHandler(deps);
    expect((await call(handler, { origin: 'https://app.azurechess.example' })).status).toBe(200);
    expect((await call(handler, { origin: 'http://localhost:3000' })).status).toBe(403);
  });

  it('produção sem BETTER_AUTH_URL: qualquer Origin é recusado', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BETTER_AUTH_URL', '');
    const { deps } = setup();
    const res = await call(createMistakeHandler(deps), { origin: 'http://localhost:3000' });
    expect(res.status).toBe(403);
  });

  it('GET não exige Origin válido (só mutações)', async () => {
    const { deps } = setup();
    const res = await call(createProfileHandler(deps), {
      method: 'GET',
      origin: 'https://evil.example',
    });
    expect(res.status).toBe(200);
  });
});

describe('rate limit por usuário nas mutações (por processo, janela deslizante)', () => {
  it('31a mutação no minuto é 429 RATE_LIMITED com Retry-After; outro usuário não é afetado', async () => {
    const { deps, world } = setup();
    const handler = createPurchaseHandler(deps);
    const body = { itemId: 'board_theme_emerald' };
    for (let i = 0; i < 30; i++) {
      const res = await call(handler, { body });
      expect(res.status).toBe(422);
      world.clock.now += 1_000;
    }
    const blocked = await call(handler, { body });
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error.code).toBe('RATE_LIMITED');
    const retry = Number(blocked.headers.get('retry-after'));
    expect(retry).toBeGreaterThanOrEqual(1);
    expect(retry).toBeLessThanOrEqual(60);
    // o limite vale entre rotas de mutação do mesmo usuário
    expect((await call(createMistakeHandler(deps))).status).toBe(429);
    expect((await call(handler, { user: 'outro', body })).status).toBe(422);

    world.clock.now += 61_000;
    expect((await call(handler, { body })).status).toBe(422);
  });

  it('leituras (GET) não consomem o limite', async () => {
    const { deps } = setup();
    for (let i = 0; i < 40; i++) {
      expect((await call(createProfileHandler(deps), { method: 'GET' })).status).toBe(200);
    }
  });
});

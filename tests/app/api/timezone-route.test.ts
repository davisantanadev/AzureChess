import { describe, expect, it } from 'vitest';
import type { ApiDeps } from '@/app/_server/api-http';
import { createTimezoneHandler } from '@/app/_server/timezone-handler';
import { completeLessonSession, getProfileView } from '@/core';
import { makeWorld } from '../../core/gamification/use-cases/support';

function setup(startMs?: number) {
  const world = makeWorld(startMs);
  const deps: ApiDeps = {
    getSessionUser: async (headers) => {
      const id = headers.get('x-test-user');
      return id ? { userId: id, isAnonymous: false, name: 'Ana' } : null;
    },
    getServices: () => world.deps,
  };
  return { world, deps, handler: createTimezoneHandler(deps) };
}

let seq = 0;
function post(
  handler: ReturnType<typeof createTimezoneHandler>,
  body: unknown,
  options: { user?: string | null; key?: string | null; origin?: string } = {}
): Promise<Response> {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (options.user !== null) headers.set('x-test-user', options.user ?? 'u1');
  if (options.key !== null) headers.set('idempotency-key', options.key ?? `tz-route-${++seq}`);
  if (options.origin) headers.set('origin', options.origin);
  return handler(
    new Request('http://localhost/api/gamification/timezone', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })
  );
}

describe('POST /api/gamification/timezone', () => {
  it('200: troca o fuso do usuário da SESSÃO', async () => {
    const { handler, world } = setup();
    const res = await post(handler, { timezone: 'America/Recife' });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ timezone: 'America/Recife' });
    const view = await getProfileView(world.deps, { userId: 'u1' });
    expect(view.streak.timezone).toBe('America/Recife');
    const other = await getProfileView(world.deps, { userId: 'u2' });
    expect(other.streak.timezone).toBe('America/Sao_Paulo');
  });

  it('401 sem sessão', async () => {
    const { handler } = setup();
    const res = await post(handler, { timezone: 'UTC' }, { user: null });
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('UNAUTHENTICATED');
  });

  it('403 com Origin estrangeira', async () => {
    const { handler } = setup();
    const res = await post(handler, { timezone: 'UTC' }, { origin: 'https://evil.example' });
    expect(res.status).toBe(403);
  });

  it.each([
    [{ timezone: 'Marte/Olympus' }],
    [{ timezone: '+03:00' }],
    [{ timezone: '' }],
    [{ timezone: 42 }],
    [{}],
    [{ timezone: 'UTC', userId: 'u2' }],
  ])('400 para corpo inválido %j', async (body) => {
    const { handler } = setup();
    const res = await post(handler, body);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('INVALID_REQUEST');
  });

  it('400 sem Idempotency-Key', async () => {
    const { handler } = setup();
    const res = await post(handler, { timezone: 'UTC' }, { key: null });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('IDEMPOTENCY_KEY_REQUIRED');
  });

  it('replay com a mesma chave = 200 idêntico; outra troca com a mesma chave = 409', async () => {
    const { handler } = setup();
    const first = await post(handler, { timezone: 'UTC' }, { key: 'tz-fixed-key-1' });
    const again = await post(handler, { timezone: 'UTC' }, { key: 'tz-fixed-key-1' });
    expect(again.status).toBe(200);
    expect(again.headers.get('idempotent-replayed')).toBe('true');
    expect(await again.json()).toEqual(await first.json());
    const conflict = await post(handler, { timezone: 'Europe/Lisbon' }, { key: 'tz-fixed-key-1' });
    expect(conflict.status).toBe(409);
  });

  it('422 TIMEZONE_LOCKED_TODAY: jogar às 23h30 e trocar para um fuso onde já é amanhã', async () => {
    // 2026-12-03T02:30Z = 2026-12-02 23:30 em São Paulo; já é dia 03 em Lisboa e Kiritimati.
    const { handler, world } = setup(Date.UTC(2026, 11, 3, 2, 30));
    const played = await completeLessonSession(world.deps, {
      userId: 'u1',
      lessonId: 'lesson_01',
      mode: 'lesson',
      accuracyPercent: 100,
      idempotencyKey: 'c:lesson-key-1',
      payloadHash: 'h',
    });
    expect(played.status === 'ok' && played.data.streak.count).toBe(1);

    const res = await post(handler, { timezone: 'Pacific/Kiritimati' });
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error.code).toBe('TIMEZONE_LOCKED_TODAY');
    expect(body.error.message).toMatch(/amanhã/);

    const replayLesson = await completeLessonSession(world.deps, {
      userId: 'u1',
      lessonId: 'lesson_02',
      mode: 'lesson',
      accuracyPercent: 100,
      idempotencyKey: 'c:lesson-key-2',
      payloadHash: 'h2',
    });
    expect(replayLesson.status === 'ok' && replayLesson.data.streak.count).toBe(1);
  });

  it('429 RATE_LIMITED após 30 mutações no minuto', async () => {
    const { handler, world } = setup();
    for (let i = 0; i < 30; i++) {
      expect((await post(handler, { timezone: i % 2 ? 'UTC' : 'Europe/Lisbon' })).status).toBe(200);
      world.clock.now += 1_000;
    }
    const blocked = await post(handler, { timezone: 'UTC' });
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error.code).toBe('RATE_LIMITED');
    expect(blocked.headers.get('retry-after')).not.toBeNull();
  });
});

import { describe, expect, it, vi } from 'vitest';
import {
  createGamificationHttpClient,
  GamificationHttpError,
} from '@/adapters/http/gamification-http-client';

const json = (status: number, body: unknown, headers?: HeadersInit) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });

const reward = {
  xpAwarded: 10,
  gemsAwarded: 2,
  heartsAwarded: 0,
  streak: { count: 1, extended: true, freezeConsumed: false, broken: false },
};

const hearts = { hearts: 4, maxHearts: 5, nextRefillInMs: 1000, isPremium: false };

function setup(response: Response | Error) {
  const fetchImpl = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  return { fetchImpl, client: createGamificationHttpClient({ fetchImpl: fetchImpl as never }) };
}

describe('gamification-http-client', () => {
  it('envia Idempotency-Key no header, JSON sem a chave no corpo e credentials same-origin', async () => {
    const { fetchImpl, client } = setup(json(200, reward));
    const result = await client.completeLesson({
      idempotencyKey: 'key-12345678',
      lessonId: 'lesson_01',
      mode: 'lesson',
      accuracyPercent: 90,
    });
    expect(result).toEqual({ ok: true, data: reward });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/lessons/complete');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('same-origin');
    expect((init.headers as Record<string, string>)['Idempotency-Key']).toBe('key-12345678');
    expect(JSON.parse(init.body as string)).toEqual({
      lessonId: 'lesson_01',
      mode: 'lesson',
      accuracyPercent: 90,
    });
  });

  it('mapeia 422 para kind "rule" com code', async () => {
    const { client } = setup(
      json(422, { error: { code: 'NO_HEARTS', message: 'Você ficou sem corações.' } })
    );
    expect(await client.recordMistake({ idempotencyKey: 'key-12345678' })).toEqual({
      ok: false,
      kind: 'rule',
      code: 'NO_HEARTS',
      message: 'Você ficou sem corações.',
    });
  });

  it.each([401, 400, 409, 413, 415, 429, 500])('mapeia %i para "unavailable"', async (status) => {
    const { client } = setup(json(status, { error: { code: 'X', message: 'falhou' } }));
    const result = await client.recordMistake({ idempotencyKey: 'key-12345678' });
    expect(result).toMatchObject({ ok: false, kind: 'unavailable', status });
  });

  it('erro de rede vira "unavailable" sem lançar', async () => {
    const { client } = setup(new TypeError('Failed to fetch'));
    expect(await client.recordMistake({ idempotencyKey: 'key-12345678' })).toMatchObject({
      ok: false,
      kind: 'unavailable',
    });
  });

  it('resposta 200 inválida (Zod) vira "unavailable"', async () => {
    const { client } = setup(json(200, { ...hearts, hearts: -1 }));
    expect(await client.recordMistake({ idempotencyKey: 'key-12345678' })).toMatchObject({
      ok: false,
      kind: 'unavailable',
    });
  });

  it('corpo não-JSON em 200 vira "unavailable"', async () => {
    const { client } = setup(new Response('<html>', { status: 200 }));
    expect(await client.recordMistake({ idempotencyKey: 'key-12345678' })).toMatchObject({
      ok: false,
      kind: 'unavailable',
    });
  });

  it('consultas (fetch*) lançam GamificationHttpError com status e rejeitam resposta inválida', async () => {
    const bad = setup(json(401, { error: { code: 'UNAUTHENTICATED', message: 'sem sessão' } }));
    await expect(bad.client.fetchProfile()).rejects.toMatchObject({
      name: 'GamificationHttpError',
      status: 401,
    });
    const invalid = setup(json(200, { nope: true }));
    await expect(invalid.client.fetchShop()).rejects.toBeInstanceOf(GamificationHttpError);
    const net = setup(new TypeError('offline'));
    await expect(net.client.fetchProgress()).rejects.toMatchObject({ status: undefined });
  });

  it('migrateGuestProgress envia { snapshot } sem Idempotency-Key', async () => {
    const { fetchImpl, client } = setup(json(200, { ok: true }));
    const snapshot = {
      version: 1 as const,
      completedLessonIds: ['lesson_01'],
      skippedUnitIds: [],
      lessonBestAccuracy: { lesson_01: 90 },
    };
    const result = await client.migrateGuestProgress(snapshot);
    expect(result.ok).toBe(true);
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>)['Idempotency-Key']).toBeUndefined();
    expect(JSON.parse(init.body as string)).toEqual({ snapshot });
  });
});

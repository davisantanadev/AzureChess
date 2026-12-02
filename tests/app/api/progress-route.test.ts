import { describe, expect, it } from 'vitest';
import { createMigrateGuestHandler } from '@/app/_server/api-handlers';
import type { ApiDeps } from '@/app/_server/api-http';
import { createProgressHandler } from '@/app/_server/progress-handler';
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
  return { deps };
}

const get = (handler: (r: Request) => Promise<Response>, user?: string) =>
  handler(
    new Request('http://localhost/api/progress', {
      headers: user ? { 'x-test-user': user } : {},
    })
  );

describe('GET /api/progress', () => {
  it('401 sem sessão, com no-store', async () => {
    const { deps } = setup();
    const response = await get(createProgressHandler(deps));
    expect(response.status).toBe(401);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('200 com snapshot vazio para usuário novo', async () => {
    const { deps } = setup();
    const response = await get(createProgressHandler(deps), 'u1');
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({
      version: 1,
      completedLessonIds: [],
      skippedUnitIds: [],
      lessonBestAccuracy: {},
    });
  });

  it('devolve só o progresso do usuário da sessão (anti-IDOR) após migrar', async () => {
    const { deps } = setup();
    const migrate = await createMigrateGuestHandler(deps)(
      new Request('http://localhost/api/progress/migrate-guest', {
        method: 'POST',
        headers: { 'x-test-user': 'u1', 'content-type': 'application/json' },
        body: JSON.stringify({
          snapshot: {
            version: 1,
            completedLessonIds: ['lesson_01'],
            skippedUnitIds: [],
            lessonBestAccuracy: { lesson_01: 80 },
          },
        }),
      })
    );
    expect(migrate.status).toBe(200);
    const mine = await (await get(createProgressHandler(deps), 'u1')).json();
    expect(mine.completedLessonIds).toEqual(['lesson_01']);
    const other = await (await get(createProgressHandler(deps), 'u2')).json();
    expect(other.completedLessonIds).toEqual([]);
  });
});

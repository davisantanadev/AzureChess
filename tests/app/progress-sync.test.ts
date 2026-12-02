import { describe, expect, it, vi } from 'vitest';
import type { TrailProgressPort, TrailProgressSnapshot } from '@/contracts';
import { mergeTrailSnapshots, syncTrailProgress } from '@/app/_client/progress-sync';

const snap = (over: Partial<TrailProgressSnapshot> = {}): TrailProgressSnapshot => ({
  version: 1,
  completedLessonIds: [],
  skippedUnitIds: [],
  lessonBestAccuracy: {},
  ...over,
});

function memoryPort(initial: TrailProgressSnapshot) {
  let current = initial;
  const port: TrailProgressPort = {
    load: () => current,
    save: vi.fn((s: TrailProgressSnapshot) => {
      current = s;
    }),
    reset: () => {
      current = snap();
    },
  };
  return port;
}

const ok = { ok: true as const, data: {} };

describe('mergeTrailSnapshots', () => {
  it('une lições/unidades e usa o máximo da precisão', () => {
    const merged = mergeTrailSnapshots(
      snap({
        completedLessonIds: ['a'],
        lessonBestAccuracy: { a: 70, b: 90 },
        lastPlayedLessonId: 'a',
      }),
      snap({
        completedLessonIds: ['b', 'a'],
        skippedUnitIds: ['u1'],
        lessonBestAccuracy: { a: 95 },
        lastPlayedLessonId: 'b',
      })
    );
    expect(merged.completedLessonIds).toEqual(['a', 'b']);
    expect(merged.skippedUnitIds).toEqual(['u1']);
    expect(merged.lessonBestAccuracy).toEqual({ a: 95, b: 90 });
    expect(merged.lastPlayedLessonId).toBe('a');
  });
});

describe('syncTrailProgress', () => {
  it('push do local e pull mesclado no localStorage', async () => {
    const port = memoryPort(snap({ completedLessonIds: ['a'], lessonBestAccuracy: { a: 80 } }));
    const api = {
      migrateGuestProgress: vi.fn(async () => ok),
      fetchProgress: vi.fn(async () =>
        snap({ completedLessonIds: ['a', 'b'], lessonBestAccuracy: { a: 80, b: 100 } })
      ),
    };
    expect(await syncTrailProgress({ port, api })).toBe('synced');
    expect(api.migrateGuestProgress).toHaveBeenCalledWith(
      snap({ completedLessonIds: ['a'], lessonBestAccuracy: { a: 80 } })
    );
    expect(port.load().completedLessonIds).toEqual(['a', 'b']);
    expect(port.load().lessonBestAccuracy).toEqual({ a: 80, b: 100 });
  });

  it('é idempotente: segunda execução não regrava o local', async () => {
    const port = memoryPort(snap({ completedLessonIds: ['a'], lessonBestAccuracy: { a: 80 } }));
    const api = {
      migrateGuestProgress: vi.fn(async () => ok),
      fetchProgress: vi.fn(async () =>
        snap({ completedLessonIds: ['a'], lessonBestAccuracy: { a: 80 } })
      ),
    };
    await syncTrailProgress({ port, api });
    await syncTrailProgress({ port, api });
    expect(port.save).not.toHaveBeenCalled();
  });

  it('local vazio não faz push, só pull', async () => {
    const port = memoryPort(snap());
    const api = {
      migrateGuestProgress: vi.fn(async () => ok),
      fetchProgress: vi.fn(async () => snap({ completedLessonIds: ['a'] })),
    };
    await syncTrailProgress({ port, api });
    expect(api.migrateGuestProgress).not.toHaveBeenCalled();
    expect(port.load().completedLessonIds).toEqual(['a']);
  });

  it('offline (push indisponível) não quebra, não faz pull e não altera o local', async () => {
    const port = memoryPort(snap({ completedLessonIds: ['a'] }));
    const api = {
      migrateGuestProgress: vi.fn(async () => ({
        ok: false as const,
        kind: 'unavailable' as const,
        message: 'offline',
      })),
      fetchProgress: vi.fn(async () => snap()),
    };
    expect(await syncTrailProgress({ port, api })).toBe('offline');
    expect(api.fetchProgress).not.toHaveBeenCalled();
    expect(port.save).not.toHaveBeenCalled();
  });

  it('falha no pull (rejeição) é silenciosa', async () => {
    const port = memoryPort(snap());
    const api = {
      migrateGuestProgress: vi.fn(async () => ok),
      fetchProgress: vi.fn(async () => {
        throw new Error('rede');
      }),
    };
    await expect(syncTrailProgress({ port, api })).resolves.toBe('offline');
  });
});

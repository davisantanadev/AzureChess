import { loadTrailCatalog } from '@/adapters/content/fs-curriculum-repository';
import { createInMemoryRepositories } from '@/adapters/db-memory/in-memory-gamification-repository';
import type { GamificationUseCaseDeps } from '@/core/gamification/use-cases';

/** 2026-12-02T12:00:00Z (quarta-feira, semana ISO 2026-W49). */
export const T0 = Date.UTC(2026, 11, 2, 12, 0, 0);
export const DAY = 86_400_000;
export const WEEK = 7 * DAY;

export interface TestWorld {
  deps: GamificationUseCaseDeps;
  repos: ReturnType<typeof createInMemoryRepositories>;
  clock: { now: number; nowMs(): number };
}

export function makeWorld(startMs: number = T0): TestWorld {
  const repos = createInMemoryRepositories();
  const clock = {
    now: startMs,
    nowMs() {
      return this.now;
    },
  };
  return {
    repos,
    clock,
    deps: {
      gamification: repos.gamification,
      trail: repos.trail,
      league: repos.league,
      clock,
      catalog: loadTrailCatalog(),
    },
  };
}

let counter = 0;
/** Chave/hash únicos e válidos para o formato de idempotência. */
export function ids(label = 'k'): { idempotencyKey: string; payloadHash: string } {
  counter += 1;
  return { idempotencyKey: `${label}-key-${counter}`, payloadHash: `${label}-hash-${counter}` };
}

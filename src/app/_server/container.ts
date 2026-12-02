import { systemClock } from '@/adapters/clock/system-clock';
import { loadTrailCatalog } from '@/adapters/content/fs-curriculum-repository';
import { createDrizzleRepositories } from '@/adapters/db-drizzle-postgres';
import { createInMemoryRepositories } from '@/adapters/db-memory/in-memory-gamification-repository';
import type { GamificationUseCaseDeps } from '@/core/gamification/use-cases';
import { migrateGuestProgress } from '@/core/gamification/use-cases';
import { getDatabase } from './db';

/**
 * Composition Root dos serviços de gamificação (portas já ligadas a adapters).
 * Com `DATABASE_URL`: repositórios Drizzle/Postgres. Sem banco: repositórios em memória,
 * UM por processo (sobrevivem ao HMR do `next dev` via `globalThis`; dados voláteis).
 */
export type AppServices = GamificationUseCaseDeps;

type MemoryRepos = ReturnType<typeof createInMemoryRepositories>;
const MEMORY_KEY = Symbol.for('azurechess.inMemoryRepositories');

function getMemoryRepositories(): MemoryRepos {
  const store = globalThis as unknown as Record<symbol, MemoryRepos | undefined>;
  store[MEMORY_KEY] ??= createInMemoryRepositories();
  return store[MEMORY_KEY];
}

let cached: { source: object | null; services: AppServices } | null = null;

export function getAppServices(): AppServices {
  const db = getDatabase();
  if (cached && cached.source === db) return cached.services;
  const repos = db ? createDrizzleRepositories(db) : getMemoryRepositories();
  const services: AppServices = {
    gamification: repos.gamification,
    trail: repos.trail,
    league: repos.league,
    clock: systemClock,
    catalog: loadTrailCatalog(),
  };
  cached = { source: db, services };
  return services;
}

/**
 * Chamada pelo hook do Better Auth quando um convidado vira conta: migra o progresso do servidor
 * (sign-up: XP, gemas, trilha, itens, ofensiva, freezes; sign-in: só a trilha) UMA vez (idempotente por `fromUserId`). O snapshot
 * do `localStorage` chega depois por `POST /api/progress/migrate-guest`.
 * Falhas de infraestrutura propagam (quem chama decide se bloqueia ou tenta de novo).
 */
export async function onGuestLinked(input: {
  fromUserId: string;
  toUserId: string;
  /** `sign-up` = conta nova (migra tudo); `sign-in` = conta existente (migra SÓ a trilha). */
  kind: 'sign-up' | 'sign-in';
}): Promise<void> {
  const result = await migrateGuestProgress(getAppServices(), input);
  if (result.status === 'ok') return;
  if (result.status === 'rejected' && result.code === 'SAME_USER') return;
  throw new Error(
    `Migração do convidado falhou (${result.status === 'rejected' ? result.code : result.status}).`
  );
}

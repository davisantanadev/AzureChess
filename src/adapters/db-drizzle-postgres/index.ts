import type { Db } from './client';
import { DrizzleGamificationRepository } from './drizzle-gamification-repository';
import { DrizzleLeagueRepository } from './drizzle-league-repository';
import { DrizzleTrailProgressRepository } from './drizzle-trail-repository';

export { createDb } from './client';
export type { CreateDbOptions, Db, DbHandle } from './client';
export { DrizzleGamificationRepository } from './drizzle-gamification-repository';
export { DrizzleLeagueRepository } from './drizzle-league-repository';
export { DrizzleTrailProgressRepository } from './drizzle-trail-repository';
export * as schema from './schema';

/** Compõe os três repositórios sobre o mesmo banco (Composition Root). */
export function createDrizzleRepositories(db: Db) {
  return {
    gamification: new DrizzleGamificationRepository(db),
    trail: new DrizzleTrailProgressRepository(db),
    league: new DrizzleLeagueRepository(db),
  };
}

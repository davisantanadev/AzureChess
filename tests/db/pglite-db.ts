import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import type { Db } from '@/adapters/db-drizzle-postgres/client';
import * as schema from '@/adapters/db-drizzle-postgres/schema';

export const MIGRATIONS_FOLDER = resolve(import.meta.dirname, '../../drizzle');

export const TABLES = [
  'gamification_events',
  'league_xp_events',
  'league_memberships',
  'league_cohorts',
  'user_inventory_items',
  'user_skipped_units',
  'user_trail_progress',
  'user_trail_state',
  'user_gamification_profiles',
] as const;

export interface TestDb {
  db: Db;
  /** Esvazia todas as tabelas (banco em memória descartável). */
  reset: () => Promise<void>;
  close: () => Promise<void>;
}

/** PGlite (Postgres 17 em processo, WASM) com as migrations REAIS geradas aplicadas. */
export async function createMigratedPglite(): Promise<TestDb> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return {
    db: db as unknown as Db,
    reset: async () => {
      await client.exec(`TRUNCATE ${TABLES.join(', ')} CASCADE`);
    },
    close: () => client.close(),
  };
}

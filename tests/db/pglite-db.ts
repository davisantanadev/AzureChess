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

/** Tabelas com `user_id` (FK -> users.id desde a 0001). `league_cohorts` não tem dono. */
export const USER_OWNED_TABLES = TABLES.filter((t) => t !== 'league_cohorts');

/**
 * SÓ PARA TESTES de repositório (nunca vai para `drizzle/`): desde a migração 0001 todo `user_id`
 * é FK -> `users.id`. As suítes de contrato usam ids arbitrários ('u1', 'user-0', ...) sem passar
 * pelo Better Auth; este trigger cria o usuário dono (`users`) sob demanda, ANTES de cada INSERT
 * nas tabelas com `user_id`. As FKs continuam valendo (cascade, rejeição de UPDATE para dono
 * inexistente); só o "usuário existe" passa a ser garantido pelo harness.
 */
export const AUTO_PROVISION_USERS_SQL = `
create or replace function test_auto_provision_user() returns trigger language plpgsql as $$
begin
  insert into users (id, name, email)
  values (new.user_id, 'Jogador de teste', new.user_id || '@test.invalid')
  on conflict (id) do nothing;
  return new;
end $$;
${USER_OWNED_TABLES.map(
  (t) =>
    `create or replace trigger ${t}_auto_user before insert on ${t} ` +
    `for each row execute function test_auto_provision_user();`
).join(' ')}
`;

/** Esvazia dados de gamificação e os usuários (cascade leva sessions/accounts). */
export const TRUNCATE_ALL_SQL = `TRUNCATE ${[...TABLES, 'users'].join(', ')} CASCADE`;

export interface CreateMigratedPgliteOptions {
  /** Instala `AUTO_PROVISION_USERS_SQL` (suítes de contrato com ids arbitrários). */
  autoProvisionUsers?: boolean;
}

export interface TestDb {
  db: Db;
  /** Esvazia todas as tabelas (banco em memória descartável). */
  reset: () => Promise<void>;
  close: () => Promise<void>;
}

/** PGlite (Postgres 17 em processo, WASM) com as migrations REAIS geradas aplicadas. */
export async function createMigratedPglite(
  options: CreateMigratedPgliteOptions = {}
): Promise<TestDb> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  if (options.autoProvisionUsers) await client.exec(AUTO_PROVISION_USERS_SQL);
  return {
    db: db as unknown as Db,
    reset: async () => {
      await client.exec(TRUNCATE_ALL_SQL);
    },
    close: () => client.close(),
  };
}

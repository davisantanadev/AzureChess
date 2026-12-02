// @vitest-environment node
import { randomBytes } from 'node:crypto';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { afterAll, beforeAll } from 'vitest';
import { createDrizzleRepositories, type Db } from '@/adapters/db-drizzle-postgres';
import * as schema from '@/adapters/db-drizzle-postgres/schema';
import { runRepositoryContract } from '../contracts/repository-contract';
import { AUTO_PROVISION_USERS_SQL, MIGRATIONS_FOLDER, TRUNCATE_ALL_SQL } from './pglite-db';
import { runSchemaAndConcurrencyTests } from './schema-and-concurrency';

/**
 * Suíte contra Postgres REAL (`npm run test:db`, exige `DATABASE_URL`). Fora do `npm test`.
 * Não toca nos dados do banco apontado: cria um banco descartável `azurechess_test_<hex>`,
 * aplica as migrations nele, roda tudo (com pool de 10 conexões = concorrência real) e o remove.
 */
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    'test:db exige DATABASE_URL apontando para um Postgres 16 (ex.: docker compose up).'
  );
}

const testDbName = `azurechess_test_${randomBytes(6).toString('hex')}`;
const adminUrl = new URL(databaseUrl);
const testUrl = new URL(databaseUrl);
testUrl.pathname = `/${testDbName}`;

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let db: Db;

beforeAll(async () => {
  await admin.unsafe(`create database "${testDbName}"`);
  client = postgres(testUrl.toString(), { max: 10 });
  const raw = drizzle(client, { schema });
  await migrate(raw, { migrationsFolder: MIGRATIONS_FOLDER });
  // FKs user_id -> users.id (0001): o harness garante o usuário dono de cada id usado.
  await client.unsafe(AUTO_PROVISION_USERS_SQL);
  db = raw as unknown as Db;
}, 60_000);

afterAll(async () => {
  await client?.end({ timeout: 5 });
  await admin.unsafe(`drop database if exists "${testDbName}" with (force)`);
  await admin.end({ timeout: 5 });
});

async function reset(): Promise<void> {
  await client.unsafe(TRUNCATE_ALL_SQL);
}

runRepositoryContract('drizzle-postgres-real', async () => {
  await reset();
  return { ...createDrizzleRepositories(db) };
});

runSchemaAndConcurrencyTests('drizzle-postgres-real', async () => {
  await reset();
  return { db, cleanup: async () => undefined };
});

// @vitest-environment node
import { afterAll, beforeAll } from 'vitest';
import { createDrizzleRepositories } from '@/adapters/db-drizzle-postgres';
import { runRepositoryContract } from '../contracts/repository-contract';
import { createMigratedPglite, type TestDb } from '../db/pglite-db';
import { runSchemaAndConcurrencyTests } from '../db/schema-and-concurrency';

/**
 * Aplica as migrations REAIS (`drizzle/`) num PGlite em memória e roda a suíte de contrato
 * dos repositórios Drizzle + testes de constraints. Um PGlite por arquivo; TRUNCATE entre testes.
 */
let shared: TestDb;

beforeAll(async () => {
  // FKs user_id -> users.id (0001): o harness garante o usuário dono de cada id usado.
  shared = await createMigratedPglite({ autoProvisionUsers: true });
}, 60_000);

afterAll(async () => {
  await shared.close();
});

runRepositoryContract('drizzle-pglite', async () => {
  await shared.reset();
  return { ...createDrizzleRepositories(shared.db) };
});

runSchemaAndConcurrencyTests('drizzle-pglite', async () => {
  await shared.reset();
  return { db: shared.db, cleanup: async () => undefined };
});

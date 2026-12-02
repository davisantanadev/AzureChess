import { drizzle } from 'drizzle-orm/postgres-js';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import postgres from 'postgres';
import * as schema from './schema';

/**
 * Tipo de banco usado pelos repositórios. É o `PgDatabase` genérico do Drizzle: aceita tanto
 * `postgres-js` (produção) quanto PGlite (testes) e também o `tx` recebido em `db.transaction`.
 */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface CreateDbOptions {
  /** Tamanho máximo do pool. Padrão 10 (conexão direta/VPS). */
  max?: number;
  /** `false` obrigatório atrás de PgBouncer/pooler em modo transaction. Padrão `true`. */
  prepare?: boolean;
}

export interface DbHandle {
  db: Db;
  /** Encerra o pool. Chame em shutdown/testes. */
  close: () => Promise<void>;
}

/**
 * Cria o cliente Drizzle sobre `postgres-js`. NÃO conecta na criação (o driver conecta sob demanda)
 * e NÃO lê `process.env`: quem chama passa a URL explicitamente.
 */
export function createDb(databaseUrl: string, options: CreateDbOptions = {}): DbHandle {
  if (databaseUrl.trim() === '') {
    throw new Error('DATABASE_URL não configurada.');
  }
  const client = postgres(databaseUrl, {
    max: options.max ?? 10,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: options.prepare ?? true,
  });
  const db = drizzle(client, { schema }) as unknown as Db;
  return { db, close: () => client.end({ timeout: 5 }) };
}

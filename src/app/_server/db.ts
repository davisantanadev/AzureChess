import { createDb, type Db } from '@/adapters/db-drizzle-postgres/client';

/**
 * Banco do servidor (Composition Root). Singleton LAZY: nada conecta na importação nem no
 * `next build`; o pool só é criado na 1a chamada e o driver conecta sob demanda.
 *
 * Sem `DATABASE_URL` => `null` (modo sem banco: dev/teste com adapters em memória).
 */
let cached: { url: string; db: Db } | null = null;

export function getDatabase(): Db | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  if (cached?.url === url) return cached.db;
  const { db } = createDb(url);
  cached = { url, db };
  return db;
}

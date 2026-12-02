import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

/**
 * Projeto separado: suíte contra Postgres real (`npm run test:db`, exige DATABASE_URL).
 * `npm test` (vitest.config.ts) NÃO a inclui: seus arquivos terminam em `.pg.ts`, não `.test.ts`.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/db/**/*.pg.ts'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});

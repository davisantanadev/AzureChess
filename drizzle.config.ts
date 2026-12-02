import { defineConfig } from 'drizzle-kit';

/**
 * `generate` só lê o schema (não conecta): não precisa de `DATABASE_URL`. Os demais comandos que
 * tocam o banco (`migrate`, `push`, `pull`, `studio`, `check`...) exigem a variável e falham aqui
 * com mensagem clara. `drizzle-kit push` só em bancos descartáveis.
 */
const OFFLINE_COMMANDS = new Set(['generate', 'up', 'check', 'export']);
const command = process.argv.slice(2).find((arg) => !arg.startsWith('-'));
const url = process.env.DATABASE_URL;

if (!url && command !== undefined && !OFFLINE_COMMANDS.has(command)) {
  throw new Error(
    `DATABASE_URL não configurada: o comando "drizzle-kit ${command}" precisa de banco.`
  );
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/adapters/db-drizzle-postgres/schema.ts',
  out: './drizzle',
  ...(url ? { dbCredentials: { url } } : {}),
  strict: true,
  verbose: true,
});

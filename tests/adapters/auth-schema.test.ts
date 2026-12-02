// @vitest-environment node
import {
  diffSchema,
  getExpectedSchema,
  type IntrospectedTable,
} from '@better-auth/core/db/internal';
import { getTableColumns, getTableName, is, Table } from 'drizzle-orm';
import { anonymous } from 'better-auth/plugins/anonymous';
import { describe, expect, it } from 'vitest';
import * as schema from '@/adapters/db-drizzle-postgres/schema';
import { MIN_PASSWORD_LENGTH } from '@/adapters/auth';

/**
 * Confere as tabelas do Better Auth em `schema.ts` contra o que a VERSÃO INSTALADA espera
 * (`getExpectedSchema`, a mesma base da checagem de runtime do adapter Drizzle), endereçando
 * como o adapter faz: chave exportada (plural) e propriedade TS de cada coluna.
 */
function introspect(source: Record<string, unknown>): IntrospectedTable[] {
  const tables: IntrospectedTable[] = [];
  for (const [name, table] of Object.entries(source)) {
    if (!is(table, Table)) continue;
    tables.push({
      name,
      columns: Object.entries(getTableColumns(table)).map(([key, column]) => ({
        name: key,
        nullable: !column.notNull,
        hasDefault: column.hasDefault,
      })),
    });
  }
  return tables;
}

const options = {
  emailAndPassword: { enabled: true, minPasswordLength: MIN_PASSWORD_LENGTH },
  plugins: [anonymous()],
};

describe('schema do Better Auth (better-auth instalado + plugin anonymous)', () => {
  it('não tem tabela nem coluna faltando (usePlural: true)', () => {
    const expected = getExpectedSchema(options, { usePlural: true });
    expect(Object.keys(expected).sort()).toEqual([
      'accounts',
      'sessions',
      'users',
      'verifications',
    ]);
    expect(diffSchema(expected, introspect(schema))).toEqual([]);
  });

  it('o comparador detecta coluna faltando (prova de que o teste não é vazio)', () => {
    const expected = getExpectedSchema(options, { usePlural: true });
    const withoutAnon = introspect(schema).map((t) =>
      t.name === 'users' ? { ...t, columns: t.columns.filter((c) => c.name !== 'isAnonymous') } : t
    );
    expect(diffSchema(expected, withoutAnon)).toEqual([
      { kind: 'missing-column', table: 'users', column: 'isAnonymous' },
    ]);
  });

  it('nomes SQL das tabelas são plurais e coerentes com as chaves', () => {
    expect(getTableName(schema.users)).toBe('users');
    expect(getTableName(schema.sessions)).toBe('sessions');
    expect(getTableName(schema.accounts)).toBe('accounts');
    expect(getTableName(schema.verifications)).toBe('verifications');
  });
});

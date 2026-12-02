import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

type Rule = { name: string; to: { path: string[] } };
const config = require('../../.dependency-cruiser.cjs') as { forbidden: Rule[] };
const rule = config.forbidden.find((r) => r.name === 'core-no-framework-or-dom');

const bloqueia = (modulePath: string): boolean =>
  (rule?.to.path ?? []).some((p) => new RegExp(p).test(modulePath));

describe('FF-01 — core/contracts não importam infra de persistência, auth ou cache', () => {
  it('a regra core-no-framework-or-dom existe', () => {
    expect(rule).toBeDefined();
  });

  it.each([
    'drizzle-orm',
    'drizzle-orm/pg-core',
    'drizzle-kit',
    'postgres',
    'pg',
    'better-auth',
    'better-auth/plugins',
    '@tanstack/react-query',
    // pacote instalado (caminho resolvido)
    'node_modules/drizzle-orm/index.js',
    'node_modules/better-auth/plugins/index.js',
    'node_modules/@tanstack/react-query/build/index.js',
    'node_modules/pg/lib/index.js',
  ])('bloqueia %s', (modulo) => {
    expect(bloqueia(modulo)).toBe(true);
  });

  it.each(['zod', 'pgn-parser', 'postgres-helpers', 'node_modules/zod/index.js', '../clock-port'])(
    'não bloqueia %s (sem falso positivo)',
    (modulo) => {
      expect(bloqueia(modulo)).toBe(false);
    }
  );
});

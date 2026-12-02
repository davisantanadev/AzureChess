import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const REPO = resolve(__dirname, '../..');
const BIN = join(REPO, 'node_modules/dependency-cruiser/bin/dependency-cruiser.mjs');
const CONFIG = join(REPO, '.dependency-cruiser.cjs');

const PROIBIDOS = [
  'drizzle-orm',
  'drizzle-orm/pg-core',
  'drizzle-kit',
  'postgres',
  'pg',
  '@types/pg',
  'better-auth',
  'better-auth/plugins',
  '@better-auth/core',
  '@better-auth/core/utils',
  '@types/better-auth',
  '@tanstack/react-query',
];

interface Violation {
  from: string;
  to: string;
  rule: { name: string };
}

describe('FF-01 — dependency-cruiser executado de verdade em fixture temporário', () => {
  let dir = '';
  let violations: Violation[] = [];

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'ff01-fixture-'));
    mkdirSync(join(dir, 'src/core'), { recursive: true });
    writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: {} }));
    writeFileSync(
      join(dir, 'src/core/a.ts'),
      PROIBIDOS.map((p, i) => `import * as m${i} from '${p}';\nexport const v${i} = m${i};`).join(
        '\n'
      )
    );
    writeFileSync(join(dir, 'src/core/b.ts'), "import { z } from 'zod';\nexport const s = z;\n");
    let out = '';
    try {
      out = execFileSync(
        process.execPath,
        [BIN, '--config', CONFIG, '--output-type', 'json', 'src'],
        { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
      );
    } catch (e) {
      // depcruise sai com código != 0 quando há violações de severidade error; o JSON vai ao stdout.
      out = (e as { stdout?: string }).stdout ?? '';
    }
    violations = (JSON.parse(out) as { summary: { violations: Violation[] } }).summary.violations;
  }, 60_000);

  afterAll(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it.each(PROIBIDOS)('reporta violação para import de %s em src/core', (pacote) => {
    const hit = violations.find(
      (v) =>
        v.rule.name === 'core-no-framework-or-dom' && v.from === 'src/core/a.ts' && v.to === pacote
    );
    expect(hit, `sem violação para ${pacote}`).toBeDefined();
  });

  it('não reporta nenhuma violação para zod (b.ts)', () => {
    expect(violations.filter((v) => v.from === 'src/core/b.ts' || v.to === 'zod')).toEqual([]);
  });

  it('o total de violações é exatamente o dos pacotes proibidos', () => {
    expect(violations).toHaveLength(PROIBIDOS.length);
  });
});

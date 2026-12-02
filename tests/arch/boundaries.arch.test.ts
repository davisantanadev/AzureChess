import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Fitness Functions — Arquitetura e PWA (FF-01 / FF-04)', () => {
  it('mantém fronteiras limpas no dependency-cruiser sem ciclos nem vazamento no core', () => {
    const depcruiseBin = resolve(
      process.cwd(),
      'node_modules/dependency-cruiser/bin/dependency-cruiser.mjs'
    );
    let out = '';
    try {
      out = execFileSync(
        process.execPath,
        [depcruiseBin, 'src', '--config', '.dependency-cruiser.cjs', '--output-type', 'json'],
        { encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 }
      );
    } catch (error) {
      // depcruise sai com código != 0 quando há violações; o JSON segue em stdout.
      const stdout = (error as { stdout?: string | Buffer }).stdout;
      if (!stdout) throw error;
      out = stdout.toString();
    }
    const result = JSON.parse(out) as {
      summary: {
        error: number;
        violations: Array<{ rule: { name: string }; from: string; to: string }>;
      };
    };
    const detalhes = result.summary.violations
      .map((v) => `${v.rule.name}: ${v.from} -> ${v.to}`)
      .join('\n');
    expect(result.summary.error, `Violações de fronteira:\n${detalhes}`).toBe(0);
  });

  it('publica manifest.webmanifest standalone compatível com PWA e MSIX edgePWA', () => {
    const raw = readFileSync(resolve(process.cwd(), 'public/manifest.webmanifest'), 'utf-8');
    const manifest = JSON.parse(raw) as Record<string, unknown>;
    expect(manifest.name).toBe('AzureChess');
    expect(manifest.display).toBe('standalone');
    expect(manifest.background_color).toBe('#131F24');
    expect(manifest.theme_color).toBe('#1CB0F6');
  });
});

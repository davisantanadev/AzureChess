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
    const out = execFileSync(
      process.execPath,
      [depcruiseBin, 'src', '--config', '.dependency-cruiser.cjs'],
      { encoding: 'utf-8' }
    );
    expect(out).not.toContain('error');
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

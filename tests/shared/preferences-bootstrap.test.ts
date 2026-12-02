import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import {
  PREFERENCES_STORAGE_KEY,
  getPreferencesBootstrapScript,
} from '@/shared/design-system/preferences-bootstrap';

function runScript(stored: string | null | 'throw'): { theme?: string; colorblind?: string } {
  const root = { dataset: {} as Record<string, string> };
  const storage = {
    getItem(key: string) {
      if (stored === 'throw') throw new Error('blocked');
      return key === PREFERENCES_STORAGE_KEY ? stored : null;
    },
  };
  new Function('localStorage', 'document', getPreferencesBootstrapScript())(storage, {
    documentElement: root,
  });
  return { theme: root.dataset.theme, colorblind: root.dataset.colorblind };
}

describe('preferences bootstrap script (anti-FOUC)', () => {
  it('usa a chave azurechess:preferences', () => {
    expect(PREFERENCES_STORAGE_KEY).toBe('azurechess:preferences');
  });

  it('aplica tema e daltonismo salvos', () => {
    expect(runScript(JSON.stringify({ theme: 'dark', colorblindMode: true }))).toEqual({
      theme: 'dark',
      colorblind: 'true',
    });
  });

  it('ignora valores desconhecidos', () => {
    expect(runScript(JSON.stringify({ theme: '"><script>', colorblindMode: 'sim' }))).toEqual({
      theme: undefined,
      colorblind: undefined,
    });
  });

  it('não lança com JSON inválido, storage vazio ou storage bloqueado', () => {
    expect(runScript('{oops')).toEqual({ theme: undefined, colorblind: undefined });
    expect(runScript(null)).toEqual({ theme: undefined, colorblind: undefined });
    expect(runScript('throw')).toEqual({ theme: undefined, colorblind: undefined });
  });

  it('ignora o objeto inteiro se qualquer campo for inválido (alinha com o provider)', () => {
    expect(runScript(JSON.stringify({ theme: 'dark', inputMode: 'x' }))).toEqual({
      theme: undefined,
      colorblind: undefined,
    });
    expect(runScript(JSON.stringify({ theme: 'dark', soundEnabled: 'sim' }))).toEqual({
      theme: undefined,
      colorblind: undefined,
    });
    expect(runScript(JSON.stringify({ theme: 'dark', showCoordinates: null }))).toEqual({
      theme: undefined,
      colorblind: undefined,
    });
    expect(runScript(JSON.stringify([{ theme: 'dark' }]))).toEqual({
      theme: undefined,
      colorblind: undefined,
    });
  });

  it('aplica quando todos os campos presentes são válidos, ignorando chaves extras', () => {
    expect(
      runScript(JSON.stringify({ theme: 'dark', inputMode: 'drag', soundEnabled: false, extra: 1 }))
    ).toEqual({ theme: 'dark', colorblind: undefined });
  });

  it('não vaza variáveis para o escopo global', () => {
    const sandbox: Record<string, unknown> = {
      localStorage: { getItem: () => JSON.stringify({ theme: 'dark', colorblindMode: true }) },
      document: { documentElement: { dataset: {} } },
    };
    const before = Object.keys(sandbox).sort();
    runInNewContext(getPreferencesBootstrapScript(), sandbox);
    expect(Object.keys(sandbox).sort()).toEqual(before);
  });
});

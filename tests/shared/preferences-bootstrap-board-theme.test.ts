import { describe, expect, it } from 'vitest';
import { BOARD_THEME_IDS } from '@/contracts';
import {
  BOARD_THEME_STORAGE_KEY,
  PREFERENCES_STORAGE_KEY,
  getPreferencesBootstrapScript,
} from '@/shared/design-system/preferences-bootstrap';

function run(store: Record<string, string>, throwing = false): Record<string, string> {
  const attrs: Record<string, string> = {};
  const root = {
    dataset: {} as Record<string, string>,
    setAttribute: (k: string, v: string) => {
      attrs[k] = v;
    },
  };
  const storage = {
    getItem(key: string) {
      if (throwing) throw new Error('blocked');
      return store[key] ?? null;
    },
  };
  new Function('localStorage', 'document', getPreferencesBootstrapScript())(storage, {
    documentElement: root,
  });
  return attrs;
}

describe('script anti-FOUC: tema do tabuleiro em cache', () => {
  it('usa uma chave própria', () => {
    expect(BOARD_THEME_STORAGE_KEY).toBe('azurechess:board-theme');
    expect(BOARD_THEME_STORAGE_KEY).not.toBe(PREFERENCES_STORAGE_KEY);
  });

  it.each(BOARD_THEME_IDS.filter((id) => id !== 'azure_slate'))(
    'aplica %s antes do paint',
    (id) => {
      expect(run({ [BOARD_THEME_STORAGE_KEY]: id })).toEqual({ 'data-board-theme': id });
    }
  );

  it('padrão (azure_slate) não define atributo', () => {
    expect(run({ [BOARD_THEME_STORAGE_KEY]: 'azure_slate' })).toEqual({});
  });

  it('valor fora da lista branca é ignorado (nada do storage vira atributo)', () => {
    expect(run({ [BOARD_THEME_STORAGE_KEY]: '"><script>alert(1)</script>' })).toEqual({});
    expect(run({ [BOARD_THEME_STORAGE_KEY]: 'board_theme_nope' })).toEqual({});
    expect(run({ [BOARD_THEME_STORAGE_KEY]: '__proto__' })).toEqual({});
    expect(run({ [BOARD_THEME_STORAGE_KEY]: 'indexOf' })).toEqual({});
  });

  it('independe das preferências (tema do tabuleiro aplica mesmo sem azurechess:preferences)', () => {
    expect(
      run({ [BOARD_THEME_STORAGE_KEY]: 'board_theme_emerald', [PREFERENCES_STORAGE_KEY]: '{oops' })
    ).toEqual({ 'data-board-theme': 'board_theme_emerald' });
  });

  it('storage bloqueado não lança', () => {
    expect(run({}, true)).toEqual({});
  });

  it('é uma IIFE sem globais e sem interpolar valores do storage', () => {
    const script = getPreferencesBootstrapScript();
    expect(script.startsWith('(function(){')).toBe(true);
    expect(script.endsWith('})();')).toBe(true);
    const sandbox: Record<string, unknown> = {};
    new Function('localStorage', 'document', 'sandbox', `with(sandbox){${script}}`)(
      { getItem: () => null },
      { documentElement: { dataset: {}, setAttribute: () => undefined } },
      sandbox
    );
    expect(Object.keys(sandbox)).toEqual([]);
    for (const id of BOARD_THEME_IDS) expect(script).toContain(id);
  });
});

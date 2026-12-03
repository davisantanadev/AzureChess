import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOARD_THEME_IDS } from '@/contracts';
import { resolveArrowVisual } from '@/shared/board/arrow-palette';

const css = readFileSync('src/app/globals.css', 'utf-8');

/** Lê um token hex dentro do bloco cujo seletor contém `data-board-theme='<id>'`. */
function themeTokens(id: string): Record<string, string> {
  const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const block = blocks.find((m) => (m[1] as string).includes(`[data-board-theme='${id}']`));
  if (!block) throw new Error(`bloco do tema ${id} ausente em globals.css`);
  const tokens: Record<string, string> = {};
  for (const m of (block[2] as string).matchAll(/--ac-board-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) {
    tokens[m[1] as string] = m[2] as string;
  }
  return tokens;
}

const lum = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const x = lum(a);
  const y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

describe('temas de tabuleiro: CSS', () => {
  it('todo tema do contrato tem bloco com as 4 variáveis', () => {
    expect(BOARD_THEME_IDS).toHaveLength(4);
    for (const id of BOARD_THEME_IDS) {
      expect(Object.keys(themeTokens(id)).sort()).toEqual([
        'coord-on-dark',
        'coord-on-light',
        'dark',
        'light',
      ]);
    }
  });

  it('azure_slate também é o padrão do :root (sem atributo)', () => {
    const rootBlock = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) =>
      /(^|\s|,)\s*:root\s*,\s*\[data-board-theme='azure_slate'\]/.test(m[1] as string)
    );
    expect(rootBlock).toBeDefined();
  });

  it('os blocos de tema vêm depois de :root/[data-theme] (a ordem decide a cascata)', () => {
    const lastBase = css.indexOf("[data-theme='dark'] {");
    for (const id of BOARD_THEME_IDS) {
      expect(css.indexOf(`[data-board-theme='${id}']`)).toBeGreaterThan(lastBase);
    }
  });

  it('os temas têm casas distintas entre si', () => {
    const pairs = BOARD_THEME_IDS.map((id) => {
      const t = themeTokens(id);
      return `${t.light}/${t.dark}`;
    });
    expect(new Set(pairs).size).toBe(BOARD_THEME_IDS.length);
  });
});

describe('temas de tabuleiro: contraste WCAG das coordenadas (texto pequeno, >= 4,5:1)', () => {
  it.each(BOARD_THEME_IDS)('%s: coordenada sobre casa clara e sobre casa escura', (id) => {
    const t = themeTokens(id);
    expect(ratio(t['coord-on-light'] as string, t.light as string)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t['coord-on-dark'] as string, t.dark as string)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(BOARD_THEME_IDS)('%s: casas claras e escuras se distinguem (>= 1,5:1)', (id) => {
    const t = themeTokens(id);
    expect(ratio(t.light as string, t.dark as string)).toBeGreaterThanOrEqual(1.5);
  });
});

describe('temas de tabuleiro: setas Okabe-Ito preservadas', () => {
  const baseline = themeTokens('azure_slate');
  const roles = ['good', 'threat', 'plan'] as const;

  it.each(BOARD_THEME_IDS)(
    '%s: cada seta (padrão e daltônica) mantém >= 80% do melhor contraste do Azure Slate',
    (id) => {
      const t = themeTokens(id);
      for (const colorblind of [false, true]) {
        for (const role of roles) {
          const stroke = resolveArrowVisual(role, colorblind).stroke;
          const best = (tokens: Record<string, string>) =>
            Math.max(ratio(stroke, tokens.light as string), ratio(stroke, tokens.dark as string));
          expect(best(t)).toBeGreaterThanOrEqual(best(baseline) * 0.8);
        }
      }
    }
  );

  it('a dupla codificação (traço + ponta) segue independente do tema', () => {
    expect(resolveArrowVisual('threat', true).dashArray).toBe('8 5');
    expect(resolveArrowVisual('plan', false).dashArray).toBe('2 6');
    expect(resolveArrowVisual('good', false).dashArray).toBeUndefined();
  });
});

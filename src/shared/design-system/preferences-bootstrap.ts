import { BOARD_THEME_IDS, DEFAULT_BOARD_THEME } from '../../contracts';

/** Chave única das preferências no localStorage (provider e script anti-FOUC). */
export const PREFERENCES_STORAGE_KEY = 'azurechess:preferences';

/**
 * Cache local do tema de tabuleiro equipado (escrito pelo `BoardThemeSync` quando o perfil chega,
 * apagado ao sair). Serve só para evitar o flash do tema padrão: o perfil continua sendo a verdade.
 */
export const BOARD_THEME_STORAGE_KEY = 'azurechess:board-theme';

/** Valores aceitos por campo; devem espelhar o schema Zod do provider. */
const ENUM_FIELDS = {
  theme: ['light', 'dark'],
  inputMode: ['both', 'click', 'drag'],
} as const;
const BOOLEAN_FIELDS = ['showCoordinates', 'colorblindMode', 'soundEnabled'] as const;

/**
 * Corpo do script síncrono executado no <head> antes do primeiro paint.
 * Aplica só se o objeto inteiro seria aceito pelo provider (mesma regra do
 * schema Zod: campos ausentes são válidos, presentes precisam ser válidos);
 * qualquer erro é ignorado. Envolvido em IIFE para não vazar variáveis globais.
 * Espera `localStorage` e `document` no escopo.
 */
export function getPreferencesBootstrapScript(): string {
  const key = JSON.stringify(PREFERENCES_STORAGE_KEY);
  const enums = JSON.stringify(ENUM_FIELDS);
  const booleans = JSON.stringify(BOOLEAN_FIELDS);
  const themes = JSON.stringify(BOARD_THEME_IDS);
  const defaultTheme = JSON.stringify(DEFAULT_BOARD_THEME);
  const themeKey = JSON.stringify(BOARD_THEME_STORAGE_KEY);
  // Tema do tabuleiro: lista branca (nunca o valor do storage vira atributo/HTML); bloco próprio
  // para não depender das preferências.
  const boardTheme = `try{var t=localStorage.getItem(${themeKey}),T=${themes};if(t&&t!==${defaultTheme}&&T.indexOf(t)>=0)document.documentElement.setAttribute('data-board-theme',t)}catch(_){}`;
  return `(function(){${boardTheme}try{var r=localStorage.getItem(${key});if(!r)return;var p=JSON.parse(r);if(!p||typeof p!=='object'||Array.isArray(p))return;var E=${enums},B=${booleans},k;for(k in E)if(p[k]!==undefined&&E[k].indexOf(p[k])<0)return;for(var i=0;i<B.length;i++)if(p[B[i]]!==undefined&&typeof p[B[i]]!=='boolean')return;var e=document.documentElement;if(p.theme)e.dataset.theme=p.theme;if(typeof p.colorblindMode==='boolean')e.dataset.colorblind=String(p.colorblindMode)}catch(_){}})();`;
}

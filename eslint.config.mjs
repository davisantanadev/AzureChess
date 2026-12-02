import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import { defineConfig, globalIgnores } from 'eslint/config';

/** FF-02: o domínio é determinístico; relógio e aleatoriedade entram por porta (`ClockPort`). */
const CORE_DETERMINISM_MESSAGE =
  'FF-02: não use relógio/aleatoriedade global em src/core; injete ClockPort ou gerador determinístico.';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Date', property: 'now', message: CORE_DETERMINISM_MESSAGE },
        { object: 'Math', property: 'random', message: CORE_DETERMINISM_MESSAGE },
        { object: 'performance', property: 'now', message: CORE_DETERMINISM_MESSAGE },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: CORE_DETERMINISM_MESSAGE,
        },
      ],
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'coverage/**',
    '.vitest/**',
    'graphify-out/**',
    '.superpowers/**',
    '.claude/**',
    'next-env.d.ts',
  ]),
]);

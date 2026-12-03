import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { metadata } from '@/app/ligas/page';

describe('/ligas', () => {
  it('define o título da página', () => {
    expect(metadata.title).toBe('Ligas · AzureChess');
  });

  it('o layout monta o GuestSessionBootstrap', () => {
    const src = readFileSync(resolve(__dirname, '../../src/app/ligas/layout.tsx'), 'utf8');
    expect(src).toContain('<GuestSessionBootstrap />');
  });
});

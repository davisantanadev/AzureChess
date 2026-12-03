import * as React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_START_FEN } from '@/core';
import { InteractiveChessboard } from '@/shared/board/interactive-chessboard';
import { readFileSync } from 'node:fs';

afterEach(cleanup);

describe('InteractiveChessboard: cores das casas vêm de CSS vars do tema', () => {
  it('casas claras e escuras usam var(--ac-board-light/dark), sem hex fixo', () => {
    const { container } = render(
      <InteractiveChessboard fen={DEFAULT_START_FEN} orientation="white" interactive={false} />
    );
    const light = container.querySelector<HTMLElement>('[data-square="a2"]');
    const dark = container.querySelector<HTMLElement>('[data-square="a1"]');
    expect(light).not.toBeNull();
    expect(dark).not.toBeNull();
    const styles = [light, dark].map((el) => el?.getAttribute('style') ?? '');
    expect(styles.some((s) => s.includes('var(--ac-board-light)'))).toBe(true);
    expect(styles.some((s) => s.includes('var(--ac-board-dark)'))).toBe(true);
  });

  it('o componente não carrega mais cores fixas do Azure Slate', () => {
    const source = readFileSync('src/shared/board/interactive-chessboard.tsx', 'utf-8');
    expect(source).not.toMatch(/#EEF6FA|#4A89B8/i);
    expect(source).toContain('var(--ac-board-coord-on-light)');
    expect(source).toContain('var(--ac-board-coord-on-dark)');
  });
});

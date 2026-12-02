import { afterEach, describe, expect, it } from 'vitest';
import { getTrailProgressPort, resetTrailProgressPortForTests } from '@/app/_client/trail-progress';

describe('getTrailProgressPort', () => {
  afterEach(() => resetTrailProgressPortForTests());

  it('devolve a mesma instância por aba no navegador', () => {
    expect(getTrailProgressPort()).toBe(getTrailProgressPort());
  });
});

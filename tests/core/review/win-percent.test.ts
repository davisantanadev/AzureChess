/**
 * Specs RED da Fase A (PR 4.1): o módulo `@/core/review/win-percent` ainda NÃO existe.
 * Estes testes devem falhar até a Fase B implementá-lo. Não alterar os testes para passar.
 */
import { describe, expect, it } from 'vitest';
import type { EngineScore } from '@/contracts';
import {
  computeMoveAccuracy,
  computePlayerAccuracy,
  normalizeScoreForMover,
  scoreToWinPercent,
} from '@/core/review/win-percent';

const cp = (value: number): EngineScore => ({ type: 'cp', value });
const mate = (value: number): EngineScore => ({ type: 'mate', value });

describe('normalizeScoreForMover', () => {
  it('mantém o score quando as cores são iguais (cp)', () => {
    expect(normalizeScoreForMover(cp(120), 'w', 'w')).toEqual(cp(120));
    expect(normalizeScoreForMover(cp(-75), 'b', 'b')).toEqual(cp(-75));
  });

  it('mantém o score quando as cores são iguais (mate)', () => {
    expect(normalizeScoreForMover(mate(3), 'w', 'w')).toEqual(mate(3));
    expect(normalizeScoreForMover(mate(-2), 'b', 'b')).toEqual(mate(-2));
  });

  it('nega o valor cp quando as cores diferem', () => {
    expect(normalizeScoreForMover(cp(120), 'w', 'b')).toEqual(cp(-120));
    expect(normalizeScoreForMover(cp(-80), 'b', 'w')).toEqual(cp(80));
  });

  it('nega o valor de mate quando as cores diferem', () => {
    expect(normalizeScoreForMover(mate(3), 'w', 'b')).toEqual(mate(-3));
    expect(normalizeScoreForMover(mate(-1), 'b', 'w')).toEqual(mate(1));
  });

  it('cp 0 permanece 0 sem virar -0', () => {
    const result = normalizeScoreForMover(cp(0), 'w', 'b');
    expect(result.type).toBe('cp');
    expect(Object.is(result.value, 0)).toBe(true);
  });

  it('não muta o score de entrada', () => {
    const input = cp(50);
    normalizeScoreForMover(input, 'w', 'b');
    expect(input).toEqual(cp(50));
  });
});

describe('scoreToWinPercent', () => {
  const formula = (x: number) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * x)) - 1);

  it('cp 0 => 50', () => {
    expect(scoreToWinPercent(cp(0))).toBeCloseTo(50, 6);
  });

  it('valores exatos da fórmula para cp 100, -100 e 300', () => {
    expect(scoreToWinPercent(cp(100))).toBeCloseTo(formula(100), 6);
    expect(scoreToWinPercent(cp(100))).toBeCloseTo(59.1, 1);
    expect(scoreToWinPercent(cp(-100))).toBeCloseTo(formula(-100), 6);
    expect(scoreToWinPercent(cp(300))).toBeCloseTo(formula(300), 6);
    expect(scoreToWinPercent(cp(300))).toBeCloseTo(75.1, 0);
  });

  it('clampa cp em [-1000, 1000]', () => {
    expect(scoreToWinPercent(cp(5000))).toBeCloseTo(scoreToWinPercent(cp(1000)), 10);
    expect(scoreToWinPercent(cp(-5000))).toBeCloseTo(scoreToWinPercent(cp(-1000)), 10);
  });

  it('é simétrica: win(x) + win(-x) = 100', () => {
    for (const x of [1, 25, 100, 250, 600, 1000, 4000]) {
      expect(scoreToWinPercent(cp(x)) + scoreToWinPercent(cp(-x))).toBeCloseTo(100, 6);
    }
  });

  it('mate positivo => 100 e mate negativo => 0', () => {
    expect(scoreToWinPercent(mate(1))).toBe(100);
    expect(scoreToWinPercent(mate(7))).toBe(100);
    expect(scoreToWinPercent(mate(-1))).toBe(0);
    expect(scoreToWinPercent(mate(-7))).toBe(0);
  });

  it('é monotônica crescente em cp', () => {
    const values = [-1000, -500, -200, -50, 0, 50, 200, 500, 1000];
    for (let i = 1; i < values.length; i += 1) {
      const prev = scoreToWinPercent(cp(values[i - 1] as number));
      const next = scoreToWinPercent(cp(values[i] as number));
      expect(next).toBeGreaterThan(prev);
    }
  });
});

describe('computeMoveAccuracy', () => {
  it('deltaWin <= 0 => exatamente 100, inclusive entrada negativa', () => {
    expect(computeMoveAccuracy(0)).toBe(100);
    expect(computeMoveAccuracy(-5)).toBe(100);
    expect(computeMoveAccuracy(-0.0001)).toBe(100);
  });

  it('deltaWin 2 => >= 85', () => {
    expect(computeMoveAccuracy(2)).toBeGreaterThanOrEqual(85);
  });

  it('deltaWin 25 => <= 40', () => {
    expect(computeMoveAccuracy(25)).toBeLessThanOrEqual(40);
  });

  it('é estritamente decrescente em 0.5..60', () => {
    let previous = computeMoveAccuracy(0.5);
    for (let delta = 1; delta <= 60; delta += 0.5) {
      const current = computeMoveAccuracy(delta);
      expect(current).toBeLessThan(previous);
      previous = current;
    }
  });

  it('fica em [0, 100] e é finita para 0..100', () => {
    for (let delta = 0; delta <= 100; delta += 1) {
      const accuracy = computeMoveAccuracy(delta);
      expect(Number.isFinite(accuracy)).toBe(true);
      expect(accuracy).toBeGreaterThanOrEqual(0);
      expect(accuracy).toBeLessThanOrEqual(100);
    }
  });
});

describe('computePlayerAccuracy', () => {
  it('lista vazia => 0', () => {
    expect(computePlayerAccuracy([])).toBe(0);
  });

  it('um elemento => o próprio valor', () => {
    expect(computePlayerAccuracy([73.5])).toBeCloseTo(73.5, 6);
  });

  it('valores uniformes => o próprio valor', () => {
    expect(computePlayerAccuracy([80, 80, 80])).toBeCloseTo(80, 6);
  });

  it('[100, 0] fica em [0, 50)', () => {
    const result = computePlayerAccuracy([100, 0]);
    expect(result).toBeGreaterThanOrEqual(0);
    expect(result).toBeLessThan(50);
  });

  it('[90, 50] é estritamente menor que a média aritmética (70)', () => {
    expect(computePlayerAccuracy([90, 50])).toBeLessThan(70);
  });

  it('resultado sempre em [0, 100]', () => {
    for (const input of [[0], [100], [0, 0, 0], [100, 100], [10, 95, 60, 3, 100]]) {
      const result = computePlayerAccuracy(input);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(100);
    }
  });

  it('não muta o array de entrada', () => {
    const input = [100, 20, 65, 90];
    const copy = [...input];
    computePlayerAccuracy(input);
    expect(input).toEqual(copy);
  });
});

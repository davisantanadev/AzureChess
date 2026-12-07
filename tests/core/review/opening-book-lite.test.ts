/**
 * Specs RED da Fase A (PR 4.1): o módulo `@/core/review/opening-book-lite` ainda NÃO existe.
 * Estes testes devem falhar até a Fase B implementá-lo. Não alterar os testes para passar.
 */
import { describe, expect, it } from 'vitest';
import { applyChessMove, DEFAULT_START_FEN } from '@/core/chess/chess-engine-rules';
import {
  findOpeningBookMove,
  isOpeningBookMove,
  OPENING_BOOK_ENTRIES,
} from '@/core/review/opening-book-lite';

/** Joga a sequência UCI a partir da posição inicial e devolve o FEN resultante. */
function play(...uciMoves: string[]): string {
  let fen = DEFAULT_START_FEN;
  for (const uci of uciMoves) {
    const result = applyChessMove(fen, uci);
    if (!result.ok) {
      throw new Error(`Lance ${uci} falhou em ${fen}: ${result.message}`);
    }
    fen = result.fen;
  }
  return fen;
}

describe('OPENING_BOOK_ENTRIES', () => {
  it('não é vazio', () => {
    expect(OPENING_BOOK_ENTRIES.length).toBeGreaterThan(0);
  });

  it('cada entrada tem fen, moveUci e openingNamePtBr não vazios', () => {
    for (const entry of OPENING_BOOK_ENTRIES) {
      expect(entry.fen.trim().length).toBeGreaterThan(0);
      expect(entry.moveUci.trim().length).toBeGreaterThan(0);
      expect(entry.openingNamePtBr.trim().length).toBeGreaterThan(0);
    }
  });

  it.each([
    ['Italiana', /Italiana/],
    ['Espanhola', /Espanhola|Ruy L[oó]pez/],
    ['Siciliana', /Siciliana/],
    ['Francesa', /Francesa/],
    ['Caro-Kann', /Caro-Kann/],
    ['Gambito da Dama', /Gambito da Dama/],
    ['Londres', /Londres/],
  ])('cobre a abertura %s', (_label, pattern) => {
    expect(OPENING_BOOK_ENTRIES.some((entry) => pattern.test(entry.openingNamePtBr))).toBe(true);
  });
});

describe('findOpeningBookMove - lances de livro', () => {
  it('1.e4 e 1.d4 a partir da posição inicial são de livro', () => {
    expect(findOpeningBookMove(DEFAULT_START_FEN, 'e2e4')).not.toBeNull();
    expect(findOpeningBookMove(DEFAULT_START_FEN, 'd2d4')).not.toBeNull();
    expect(isOpeningBookMove(DEFAULT_START_FEN, 'e2e4')).toBe(true);
    expect(isOpeningBookMove(DEFAULT_START_FEN, 'd2d4')).toBe(true);
  });

  it('Italiana: 1.e4 e5 2.Nf3 Nc6 3.Bc4', () => {
    const fen = play('e2e4', 'e7e5', 'g1f3', 'b8c6');
    expect(findOpeningBookMove(fen, 'f1c4')?.openingNamePtBr).toMatch(/Italiana/);
  });

  it('Espanhola: 1.e4 e5 2.Nf3 Nc6 3.Bb5', () => {
    const fen = play('e2e4', 'e7e5', 'g1f3', 'b8c6');
    expect(findOpeningBookMove(fen, 'f1b5')?.openingNamePtBr).toMatch(/Espanhola|Ruy L[oó]pez/);
  });

  it('Siciliana: 1.e4 c5', () => {
    const fen = play('e2e4');
    expect(findOpeningBookMove(fen, 'c7c5')?.openingNamePtBr).toMatch(/Siciliana/);
  });

  it('Francesa: 1.e4 e6', () => {
    const fen = play('e2e4');
    expect(findOpeningBookMove(fen, 'e7e6')?.openingNamePtBr).toMatch(/Francesa/);
  });

  it('Caro-Kann: 1.e4 c6', () => {
    const fen = play('e2e4');
    expect(findOpeningBookMove(fen, 'c7c6')?.openingNamePtBr).toMatch(/Caro-Kann/);
  });

  it('Gambito da Dama: 1.d4 d5 2.c4', () => {
    const fen = play('d2d4', 'd7d5');
    expect(findOpeningBookMove(fen, 'c2c4')?.openingNamePtBr).toMatch(/Gambito da Dama/);
  });

  it('Londres: 1.d4 d5 2.Bf4', () => {
    const fen = play('d2d4', 'd7d5');
    expect(findOpeningBookMove(fen, 'c1f4')?.openingNamePtBr).toMatch(/Londres/);
  });
});

describe('findOpeningBookMove - normalização', () => {
  it('ignora contadores de meio-lance e lance completo no FEN', () => {
    const fen = play('e2e4', 'e7e5', 'g1f3', 'b8c6');
    const altered = [...fen.split(' ').slice(0, 4), '7', '42'].join(' ');
    expect(altered).not.toBe(fen);
    expect(findOpeningBookMove(altered, 'f1c4')?.openingNamePtBr).toMatch(/Italiana/);
    expect(isOpeningBookMove(altered, 'f1c4')).toBe(true);
  });

  it('compara o UCI sem diferenciar maiúsculas de minúsculas', () => {
    expect(findOpeningBookMove(DEFAULT_START_FEN, 'E2E4')).not.toBeNull();
    expect(isOpeningBookMove(DEFAULT_START_FEN, 'E2E4')).toBe(true);
  });
});

describe('findOpeningBookMove - fora do livro', () => {
  const nonBook: Array<[string, string, string]> = [
    ['1.e4 e5 2.Ke2', play('e2e4', 'e7e5'), 'e1e2'],
    ['1.a4 a partir da posição inicial', DEFAULT_START_FEN, 'a2a4'],
    [
      'meio-jogo arbitrário',
      'r2q1rk1/pp2bppp/2n1bn2/3pp3/4P3/2NP1N1P/PPP1BPP1/R1BQ1RK1 w - - 0 9',
      'c1g5',
    ],
  ];

  it.each(nonBook)('%s não é de livro', (_label, fen, uci) => {
    expect(findOpeningBookMove(fen, uci)).toBeNull();
    expect(isOpeningBookMove(fen, uci)).toBe(false);
  });

  it('FEN inválido retorna null/false sem lançar', () => {
    expect(() => findOpeningBookMove('not a fen', 'e2e4')).not.toThrow();
    expect(findOpeningBookMove('not a fen', 'e2e4')).toBeNull();
    expect(() => isOpeningBookMove('not a fen', 'e2e4')).not.toThrow();
    expect(isOpeningBookMove('not a fen', 'e2e4')).toBe(false);
  });
});

describe('isOpeningBookMove', () => {
  it('concorda com findOpeningBookMove', () => {
    const cases: Array<[string, string]> = [
      [DEFAULT_START_FEN, 'e2e4'],
      [DEFAULT_START_FEN, 'a2a4'],
      [play('d2d4', 'd7d5'), 'c2c4'],
      [play('e2e4', 'e7e5'), 'e1e2'],
      ['not a fen', 'e2e4'],
    ];
    for (const [fen, uci] of cases) {
      expect(isOpeningBookMove(fen, uci)).toBe(findOpeningBookMove(fen, uci) !== null);
    }
  });
});

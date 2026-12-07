import { applyChessMove, DEFAULT_START_FEN, loadChessPosition } from '../chess/chess-engine-rules';

/** Livro de aberturas enxuto, curado à mão (CC0-1.0). */
export interface OpeningBookEntry {
  /** FEN normalizado (tabuleiro, vez, roque, en passant) da posição ANTES do lance. */
  readonly fen: string;
  readonly moveUci: string;
  readonly openingNamePtBr: string;
}

export interface OpeningBookMatch {
  readonly moveUci: string;
  readonly openingNamePtBr: string;
}

type BookLine = ReadonlyArray<readonly [uci: string, name: string]>;

const E4 = 'Abertura do Peão do Rei';
const OPEN_GAME = 'Jogo Aberto (1.e4 e5)';
const KNIGHT = 'Jogo Aberto: Cavalo do Rei';
const THREE_KNIGHTS = 'Jogo Aberto: Defesa dos Três Cavalos';
const SICILIAN = 'Defesa Siciliana';
const SICILIAN_OPEN = 'Defesa Siciliana: Variante Aberta';
const FRENCH = 'Defesa Francesa';
const CARO = 'Defesa Caro-Kann';
const D4 = 'Abertura do Peão da Dama';
const D4_D5 = 'Abertura do Peão da Dama: Defesa 1...d5';
const QG = 'Gambito da Dama';
const QGD = 'Gambito da Dama Recusado';
const LONDON = 'Sistema Londres';
const RUY = 'Abertura Espanhola (Ruy López)';
const RUY_MORPHY = 'Abertura Espanhola (Ruy López): Variante Morphy';
const RUY_CLOSED = 'Abertura Espanhola (Ruy López): Variante Fechada';
const GIUOCO = 'Abertura Italiana: Giuoco Piano';

const BOOK_LINES: readonly BookLine[] = [
  [
    ['e2e4', E4],
    ['e7e5', OPEN_GAME],
    ['g1f3', KNIGHT],
    ['b8c6', THREE_KNIGHTS],
    ['f1c4', 'Abertura Italiana'],
    ['f8c5', GIUOCO],
    ['c2c3', `${GIUOCO}, plano com c3`],
    ['g8f6', `${GIUOCO}, plano com c3`],
    ['d2d4', `${GIUOCO}, centro com d4`],
  ],
  [
    ['e2e4', E4],
    ['e7e5', OPEN_GAME],
    ['g1f3', KNIGHT],
    ['b8c6', THREE_KNIGHTS],
    ['f1b5', RUY],
    ['a7a6', RUY_MORPHY],
    ['b5a4', RUY_MORPHY],
    ['g8f6', RUY_MORPHY],
    ['e1g1', RUY_CLOSED],
    ['f8e7', RUY_CLOSED],
    ['f1e1', RUY_CLOSED],
    ['b7b5', RUY_CLOSED],
    ['a4b3', RUY_CLOSED],
    ['d7d6', RUY_CLOSED],
    ['c2c3', RUY_CLOSED],
  ],
  [
    ['e2e4', E4],
    ['e7e5', OPEN_GAME],
    ['g1f3', KNIGHT],
    ['b8c6', THREE_KNIGHTS],
    ['d2d4', 'Abertura Escocesa'],
    ['e5d4', 'Abertura Escocesa'],
    ['f3d4', 'Abertura Escocesa'],
  ],
  [
    ['e2e4', E4],
    ['e7e5', OPEN_GAME],
    ['g1f3', KNIGHT],
    ['g8f6', 'Defesa Russa (Petrov)'],
  ],
  [
    ['e2e4', E4],
    ['c7c5', SICILIAN],
    ['g1f3', SICILIAN_OPEN],
    ['d7d6', 'Defesa Siciliana: Variante Najdorf/Dragão'],
    ['d2d4', SICILIAN_OPEN],
    ['c5d4', SICILIAN_OPEN],
    ['f3d4', SICILIAN_OPEN],
    ['g8f6', SICILIAN_OPEN],
    ['b1c3', SICILIAN_OPEN],
  ],
  [
    ['e2e4', E4],
    ['c7c5', SICILIAN],
    ['g1f3', SICILIAN_OPEN],
    ['b8c6', 'Defesa Siciliana: Variante Clássica'],
  ],
  [
    ['e2e4', E4],
    ['c7c5', SICILIAN],
    ['g1f3', SICILIAN_OPEN],
    ['e7e6', 'Defesa Siciliana: Variante Paulsen'],
  ],
  [
    ['e2e4', E4],
    ['e7e6', FRENCH],
    ['d2d4', FRENCH],
    ['d7d5', FRENCH],
    ['b1c3', 'Defesa Francesa: Variante Clássica'],
    ['g8f6', 'Defesa Francesa: Variante Clássica'],
    ['c1g5', 'Defesa Francesa: Variante Clássica'],
  ],
  [
    ['e2e4', E4],
    ['e7e6', FRENCH],
    ['d2d4', FRENCH],
    ['d7d5', FRENCH],
    ['e4e5', 'Defesa Francesa: Variante do Avanço'],
    ['c7c5', 'Defesa Francesa: Variante do Avanço'],
    ['c2c3', 'Defesa Francesa: Variante do Avanço'],
  ],
  [
    ['e2e4', E4],
    ['e7e6', FRENCH],
    ['d2d4', FRENCH],
    ['d7d5', FRENCH],
    ['b1d2', 'Defesa Francesa: Variante Tarrasch'],
  ],
  [
    ['e2e4', E4],
    ['c7c6', CARO],
    ['d2d4', CARO],
    ['d7d5', CARO],
    ['b1c3', 'Defesa Caro-Kann: Variante Clássica'],
    ['d5e4', 'Defesa Caro-Kann: Variante Clássica'],
    ['c3e4', 'Defesa Caro-Kann: Variante Clássica'],
  ],
  [
    ['e2e4', E4],
    ['c7c6', CARO],
    ['d2d4', CARO],
    ['d7d5', CARO],
    ['e4e5', 'Defesa Caro-Kann: Variante do Avanço'],
  ],
  [
    ['d2d4', D4],
    ['d7d5', D4_D5],
    ['c2c4', QG],
    ['e7e6', QGD],
    ['b1c3', QGD],
    ['g8f6', QGD],
    ['c1g5', QGD],
  ],
  [
    ['d2d4', D4],
    ['d7d5', D4_D5],
    ['c2c4', QG],
    ['d5c4', 'Gambito da Dama Aceito'],
    ['g1f3', 'Gambito da Dama Aceito'],
  ],
  [
    ['d2d4', D4],
    ['d7d5', D4_D5],
    ['c2c4', QG],
    ['c7c6', 'Gambito da Dama: Defesa Eslava'],
  ],
  [
    ['d2d4', D4],
    ['d7d5', D4_D5],
    ['c1f4', LONDON],
    ['g8f6', LONDON],
    ['e2e3', LONDON],
    ['e7e6', LONDON],
    ['g1f3', LONDON],
  ],
  [
    ['d2d4', D4],
    ['d7d5', D4_D5],
    ['g1f3', 'Abertura do Peão da Dama: Sistema com Cf3'],
    ['g8f6', 'Abertura do Peão da Dama: Sistema com Cf3'],
    ['c1f4', LONDON],
  ],
  [
    ['d2d4', D4],
    ['g8f6', 'Defesa Índia'],
    ['c1f4', LONDON],
    ['d7d5', LONDON],
    ['e2e3', LONDON],
  ],
  [
    ['d2d4', D4],
    ['g8f6', 'Defesa Índia'],
    ['c2c4', 'Defesa Índia: Sistema com c4'],
    ['e7e6', 'Defesa Índia: Sistema com c4'],
  ],
  [
    ['c2c4', 'Abertura Inglesa'],
    ['e7e5', 'Abertura Inglesa: Siciliana Invertida'],
    ['b1c3', 'Abertura Inglesa: Siciliana Invertida'],
  ],
  [
    ['g1f3', 'Abertura Réti'],
    ['d7d5', 'Abertura Réti'],
    ['c2c4', 'Abertura Réti: Gambito da Dama Invertido'],
  ],
];

const NORMALIZED_FEN_FIELDS = 4;

/** Mantém só tabuleiro, vez, roque e en passant (ignora contadores de meio-lance e lance). */
function normalizeFen(fen: string): string {
  return fen.trim().split(/\s+/).slice(0, NORMALIZED_FEN_FIELDS).join(' ');
}

function bookKey(fen: string, moveUci: string): string {
  return `${normalizeFen(fen)}|${moveUci.trim().toLowerCase()}`;
}

function buildBook(): readonly OpeningBookEntry[] {
  const entries: OpeningBookEntry[] = [];
  const seen = new Set<string>();

  for (const line of BOOK_LINES) {
    let fen = DEFAULT_START_FEN;
    for (const [uci, name] of line) {
      const result = applyChessMove(fen, uci);
      if (!result.ok) {
        throw new Error(`Livro de aberturas inválido: lance ${uci} ilegal em ${fen}.`);
      }
      const key = bookKey(fen, uci);
      if (!seen.has(key)) {
        seen.add(key);
        entries.push({ fen: normalizeFen(fen), moveUci: uci, openingNamePtBr: name });
      }
      fen = result.fen;
    }
  }

  return entries;
}

export const OPENING_BOOK_ENTRIES: readonly OpeningBookEntry[] = buildBook();

const BOOK_INDEX: ReadonlyMap<string, OpeningBookEntry> = new Map(
  OPENING_BOOK_ENTRIES.map((entry) => [bookKey(entry.fen, entry.moveUci), entry])
);

/** Procura o lance UCI no livro para a posição dada; `null` se fora do livro ou FEN inválido. */
export function findOpeningBookMove(fen: string, moveUci: string): OpeningBookMatch | null {
  if (typeof moveUci !== 'string') {
    return null;
  }
  const loaded = loadChessPosition(fen);
  if (!loaded.ok) {
    return null;
  }
  const entry = BOOK_INDEX.get(bookKey(loaded.state.fen, moveUci));
  return entry ? { moveUci: entry.moveUci, openingNamePtBr: entry.openingNamePtBr } : null;
}

export function isOpeningBookMove(fen: string, moveUci: string): boolean {
  return findOpeningBookMove(fen, moveUci) !== null;
}

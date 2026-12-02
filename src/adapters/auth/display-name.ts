/**
 * Regras do nome exibido a terceiros (liga semanal etc.), aplicadas no servidor em TODA criação
 * e edição de usuário (`databaseHooks` do Better Auth), nunca só no front.
 *
 * - Normaliza: NFC, qualquer espaço em branco vira um espaço, remove caracteres de controle e de
 *   formatação invisíveis (zero-width, overrides bidi), colapsa espaços repetidos e apara.
 * - Obrigatório e com no máximo `DISPLAY_NAME_MAX_LENGTH` caracteres (code points), após normalizar.
 *   Acima do limite REJEITA (não trunca: o usuário vê o que será exibido).
 * - Conta NÃO anônima não pode usar nome que imite "Convidado" (rótulo dos convidados na liga):
 *   comparação por "esqueleto" (sem acentos, caixa, espaços, pontuação e trocas comuns como 0->o).
 */
export const DISPLAY_NAME_MAX_LENGTH = 30;

export type DisplayNameResult = { ok: true; value: string } | { ok: false; message: string };

const RESERVED_SKELETONS = ['convidad'];

/** Trocas visuais comuns (leet e homóglifos cirílicos, por code point) antes da comparação. */
const LOOKALIKES = new Map<string, string>([
  ['0', 'o'],
  ['1', 'i'],
  ['!', 'i'],
  ['|', 'i'],
  ['3', 'e'],
  ['4', 'a'],
  ['@', 'a'],
  ['5', 's'],
  ['$', 's'],
  ['7', 't'],
  [String.fromCodePoint(0x0430), 'a'],
  [String.fromCodePoint(0x0441), 'c'],
  [String.fromCodePoint(0x0435), 'e'],
  [String.fromCodePoint(0x0456), 'i'],
  [String.fromCodePoint(0x043e), 'o'],
  [String.fromCodePoint(0x0440), 'p'],
  [String.fromCodePoint(0x0432), 'v'],
]);

function skeleton(value: string): string {
  return Array.from(value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase())
    .map((ch) => LOOKALIKES.get(ch) ?? ch)
    .join('')
    .replace(/[^a-z]/g, '');
}

export function normalizeDisplayName(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/\s+/gu, ' ')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/ {2,}/g, ' ')
    .trim();
}

export function imitatesGuestName(value: string): boolean {
  const s = skeleton(value);
  return RESERVED_SKELETONS.some((reserved) => s.includes(reserved));
}

export function validateDisplayName(
  raw: unknown,
  options: { isAnonymous: boolean }
): DisplayNameResult {
  if (typeof raw !== 'string') return { ok: false, message: 'Informe um nome.' };
  const value = normalizeDisplayName(raw);
  if (value.length === 0) return { ok: false, message: 'Informe um nome.' };
  if (Array.from(value).length > DISPLAY_NAME_MAX_LENGTH) {
    return {
      ok: false,
      message: `O nome deve ter no máximo ${DISPLAY_NAME_MAX_LENGTH} caracteres.`,
    };
  }
  if (!options.isAnonymous && imitatesGuestName(value)) {
    return {
      ok: false,
      message: 'Esse nome é reservado para convidados. Escolha outro nome.',
    };
  }
  return { ok: true, value };
}

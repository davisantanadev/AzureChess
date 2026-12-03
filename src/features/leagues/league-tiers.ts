import type { LeagueTier } from '@/contracts';

export const LEAGUE_TIER_LABELS: Record<LeagueTier, string> = {
  peao: 'Peão',
  cavalo: 'Cavalo',
  bispo: 'Bispo',
  torre: 'Torre',
  dama: 'Dama',
  grande_mestre: 'Grande Mestre',
};

/** Ordem crescente das divisões (Peão -> Grande Mestre). */
export const LEAGUE_TIER_ORDER: readonly LeagueTier[] = [
  'peao',
  'cavalo',
  'bispo',
  'torre',
  'dama',
  'grande_mestre',
];

const MINUTE_MS = 60_000;

/** "Termina em 3 d 4 h" / "Termina em 5 h 10 min" / "Termina em 12 min" / "Semana encerrada". Puro. */
export function formatTimeRemaining(endsAtMs: number, nowMs: number): string {
  const remaining = endsAtMs - nowMs;
  if (remaining <= 0) return 'Semana encerrada';
  const totalMinutes = Math.ceil(remaining / MINUTE_MS);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `Termina em ${days} d ${hours} h`;
  if (hours > 0) return `Termina em ${hours} h ${minutes} min`;
  return `Termina em ${minutes} min`;
}

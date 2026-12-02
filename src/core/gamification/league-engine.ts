import {
  COHORT_MAX_SIZE,
  LEAGUE_TIERS,
  type LeagueStandingEntry,
  type LeagueTier,
  type LeagueZone,
} from '@/contracts/gamification-schema';

/**
 * Motor de ligas assincronas (sem PvP sincrono). Dominio puro: o tempo entra sempre por
 * parametro (`nowMs`), nunca de relogio global.
 */

export interface CohortMemberInput {
  userId: string;
  displayName: string;
  weeklyXp: number;
  updatedAtMs: number;
}

/** Posicoes (1..N) que sobem de liga. */
export const PROMOTION_SLOTS = 5;
/** Posicoes finais que descem de liga. */
export const DEMOTION_SLOTS = 5;

const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;

function assertValidInstant(nowMs: number): void {
  if (!Number.isFinite(nowMs)) {
    throw new Error(`nowMs deve ser um instante finito em ms; recebido ${String(nowMs)}.`);
  }
}

/** Segunda-feira 00:00 UTC da semana que contem `nowMs`. */
function weekStartMs(nowMs: number): number {
  assertValidInstant(nowMs);
  const day = Math.floor(nowMs / DAY_MS);
  // 1970-01-01 foi quinta-feira: (day + 3) % 7 => 0 = segunda.
  const sinceMonday = (((day + 3) % 7) + 7) % 7;
  return (day - sinceMonday) * DAY_MS;
}

/** Chave da semana ISO-8601 em UTC, formato 'YYYY-Www'. */
export function getIsoWeekKey(nowMs: number): string {
  const startMs = weekStartMs(nowMs);
  // A semana ISO pertence ao ano de sua quinta-feira.
  const thursday = new Date(startMs + 3 * DAY_MS);
  const isoYear = thursday.getUTCFullYear();
  const dayOfYear = Math.floor((thursday.getTime() - Date.UTC(isoYear, 0, 1)) / DAY_MS);
  const week = Math.floor(dayOfYear / 7) + 1;
  return `${isoYear}-W${String(week).padStart(2, '0')}`;
}

/** Limites da semana ISO: [startMs, endMs), endMs = segunda 00:00 UTC seguinte. */
export function getIsoWeekBounds(nowMs: number): { startMs: number; endMs: number } {
  const startMs = weekStartMs(nowMs);
  return { startMs, endMs: startMs + WEEK_MS };
}

/** Milissegundos ate o fim da semana ISO (sempre > 0). */
export function msUntilWeekEnd(nowMs: number): number {
  return getIsoWeekBounds(nowMs).endMs - nowMs;
}

function validateEntries(entries: readonly CohortMemberInput[]): void {
  if (entries.length > COHORT_MAX_SIZE) {
    throw new Error(
      `uma coorte tem no máximo ${COHORT_MAX_SIZE} jogadores; recebido ${entries.length}.`
    );
  }
  const seen = new Set<string>();
  for (const e of entries) {
    if (seen.has(e.userId)) {
      throw new Error(`userId duplicado na coorte: "${e.userId}".`);
    }
    seen.add(e.userId);
    if (e.displayName.trim() === '') {
      throw new Error(`displayName não pode ser vazio ou só espaços (userId "${e.userId}").`);
    }
    if (!Number.isInteger(e.weeklyXp) || e.weeklyXp < 0) {
      throw new Error(
        `weeklyXp deve ser inteiro >= 0 (userId "${e.userId}", valor ${e.weeklyXp}).`
      );
    }
    if (!Number.isInteger(e.updatedAtMs) || e.updatedAtMs < 0) {
      throw new Error(
        `updatedAtMs deve ser inteiro >= 0 (userId "${e.userId}", valor ${e.updatedAtMs}).`
      );
    }
  }
}

/**
 * Ordena a coorte e atribui rank e zona.
 *
 * Ordem: weeklyXp DESC, updatedAtMs ASC (quem chegou antes ao mesmo XP fica a frente),
 * userId ASC.
 *
 * `tier` e o 3o parametro (apos `currentUserId`). `displayName` vazio ou so espacos lanca erro.
 *
 * Decisoes: promocao exige weeklyXp > 0; coorte de 1 a 5 membros com XP sobe toda (todos
 * ficam em rank <= 5 e ninguem e rebaixado).
 *
 * Zonas (sem sobreposicao; promocao tem prioridade):
 * - promotion: rank <= 5 E weeklyXp > 0 (XP zero nunca e promovido), exceto tier grande_mestre.
 * - demotion: ultimas 5 posicoes, mas somente entre ranks > 5 (o top 5 nunca e rebaixado);
 *   logo n <= 5 => ninguem rebaixa; n = 7 => ranks 6 e 7; n >= 10 => ultimas 5. Exceto tier peao.
 * - safe: demais (inclui top 5 com XP zero).
 */
export function rankCohortMembers(
  entries: readonly CohortMemberInput[],
  currentUserId: string,
  tier: LeagueTier
): LeagueStandingEntry[] {
  validateEntries(entries);
  const sorted = [...entries].sort(
    (a, b) =>
      b.weeklyXp - a.weeklyXp ||
      a.updatedAtMs - b.updatedAtMs ||
      (a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0)
  );
  const total = sorted.length;
  const demotionStartsAt = Math.max(PROMOTION_SLOTS + 1, total - DEMOTION_SLOTS + 1);

  return sorted.map((e, i): LeagueStandingEntry => {
    const rank = i + 1;
    let zone: LeagueZone = 'safe';
    if (rank <= PROMOTION_SLOTS) {
      if (tier !== 'grande_mestre' && e.weeklyXp > 0) zone = 'promotion';
    } else if (rank >= demotionStartsAt && tier !== 'peao') {
      zone = 'demotion';
    }
    return {
      userId: e.userId,
      displayName: e.displayName,
      weeklyXp: e.weeklyXp,
      updatedAtMs: e.updatedAtMs,
      rank,
      zone,
      isCurrentUser: e.userId === currentUserId,
    };
  });
}

/** Novo tier apos o fechamento semanal (limites: peao e grande_mestre). */
export function resolveWeeklyTierTransition(tier: LeagueTier, zone: LeagueZone): LeagueTier {
  const index = LEAGUE_TIERS.indexOf(tier);
  const delta = zone === 'promotion' ? 1 : zone === 'demotion' ? -1 : 0;
  const next = Math.min(LEAGUE_TIERS.length - 1, Math.max(0, index + delta));
  return LEAGUE_TIERS[next] ?? tier;
}

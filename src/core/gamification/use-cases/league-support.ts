import type {
  GamificationProfile,
  LeagueStandingEntry,
  LeagueTier,
} from '@/contracts/gamification-schema';
import type { IsoWeekKey, LeagueCohortRecord } from '@/contracts/league-repository-port';
import { getIsoWeekKey, rankCohortMembers, resolveWeeklyTierTransition } from '../league-engine';
import type { GamificationUseCaseDeps } from './types';

const WEEK_MS = 7 * 86_400_000;
const FALLBACK_DISPLAY_NAME = 'Jogador';

/**
 * Hash não criptográfico de 53 bits (cyrb53), puro e determinístico, usado só para gerar ids
 * opacos estáveis na exibição da liga. Não é um segredo: protege contra exposição acidental
 * do `userId` alheio, não contra força bruta de quem já conhece o `userId`.
 */
function cyrb53(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const value = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return value.toString(16).padStart(14, '0');
}

/** Id opaco e estável de um membro dentro de uma coorte (`p_` + hash curto de cohortId+userId). */
export function opaqueMemberId(cohortId: string, userId: string): string {
  return `p_${cyrb53(`${cohortId}\u0000${userId}`)}`;
}

export interface LeagueMembership {
  weekKey: IsoWeekKey;
  cohort: LeagueCohortRecord;
}

/**
 * Resolve a coorte da semana atual do usuário:
 * 1. se o perfil guarda a semana ISO IMEDIATAMENTE anterior, calcula a transição de tier pela
 *    posição final dele na coorte daquela semana e grava `leagueTier`/`leagueWeekKey` via
 *    `applyEconomicEvent` (chave `league-transition:${semana}`, idempotente);
 * 2. aloca (ou recupera) a coorte aberta da semana atual na divisão resultante.
 * Lacuna maior que uma semana: o tier é mantido (sem promoção/rebaixamento retroativo).
 * Status `conflict` na transição é ERRO (lança): a chave `league-transition:` é interna e a camada
 * HTTP prefixa as chaves do cliente (`c:`) para que nunca colidam com ela.
 */
export async function resolveLeagueMembership(
  deps: GamificationUseCaseDeps,
  userId: string,
  profile: GamificationProfile,
  nowMs: number
): Promise<LeagueMembership> {
  const weekKey = getIsoWeekKey(nowMs);
  let tier: LeagueTier = profile.leagueTier;

  if (profile.leagueWeekKey !== weekKey) {
    let nextTier: LeagueTier = profile.leagueTier;
    const previousWeek = getIsoWeekKey(nowMs - WEEK_MS);
    if (profile.leagueWeekKey === previousWeek) {
      const previous = await deps.league.findUserCohort(previousWeek, userId);
      if (previous) {
        const entries = await deps.league.listCohortEntries(previous.cohortId);
        const ranked = rankCohortMembers(normalizeEntries(entries), userId, previous.tier);
        const me = ranked.find((entry) => entry.isCurrentUser);
        if (me) nextTier = resolveWeeklyTierTransition(previous.tier, me.zone);
      }
    }
    const resolved = await deps.gamification.applyEconomicEvent(userId, {
      idempotencyKey: `league-transition:${weekKey}`,
      eventType: 'league_transition',
      payloadHash: `league-transition:${weekKey}`,
      mutate: (current) =>
        current.leagueWeekKey === weekKey
          ? { profile: current }
          : { profile: { ...current, leagueTier: nextTier, leagueWeekKey: weekKey } },
    });
    // Chave interna ocupada por outro evento (colisão/ataque): NUNCA seguir com o estado antigo,
    // senão o rebaixamento/promoção seria ignorado em silêncio.
    if (resolved.status === 'conflict') {
      throw new Error('Conflito de idempotência na transição semanal da liga.');
    }
    tier = resolved.state.profile.leagueTier;
  }

  const cohort = await deps.league.findOrCreateOpenCohort(weekKey, tier, userId, nowMs);
  return { weekKey, cohort };
}

function normalizeEntries<T extends { displayName: string }>(entries: readonly T[]): T[] {
  return entries.map((entry) => ({
    ...entry,
    displayName: entry.displayName.trim() === '' ? FALLBACK_DISPLAY_NAME : entry.displayName,
  }));
}

/**
 * Classificação da coorte para exibição. Nunca expõe o `userId` de outros membros: eles recebem
 * id opaco estável; nomes iguais/contendo o `userId` (rótulo provisório dos adapters) são trocados
 * por um nome genérico.
 */
export async function buildStandings(
  deps: GamificationUseCaseDeps,
  cohort: LeagueCohortRecord,
  userId: string
): Promise<LeagueStandingEntry[]> {
  const entries = await deps.league.listCohortEntries(cohort.cohortId);
  const ranked = rankCohortMembers(normalizeEntries(entries), userId, cohort.tier);
  return ranked.map((entry) => {
    if (entry.isCurrentUser) return entry;
    const opaque = opaqueMemberId(cohort.cohortId, entry.userId);
    const leaksId = entry.displayName.includes(entry.userId);
    return {
      ...entry,
      userId: opaque,
      displayName: leaksId ? `${FALLBACK_DISPLAY_NAME} ${opaque.slice(2, 6)}` : entry.displayName,
    };
  });
}

/** Posição (rank/zona) do usuário na coorte, ou `null` se ele não aparece nela. */
export async function getMyStanding(
  deps: GamificationUseCaseDeps,
  cohort: LeagueCohortRecord,
  userId: string
): Promise<{ rank: number; zone: LeagueStandingEntry['zone'] } | null> {
  const entries = await deps.league.listCohortEntries(cohort.cohortId);
  const ranked = rankCohortMembers(normalizeEntries(entries), userId, cohort.tier);
  const me = ranked.find((entry) => entry.isCurrentUser);
  return me ? { rank: me.rank, zone: me.zone } : null;
}

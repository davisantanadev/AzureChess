import type { LeagueCohortView } from '@/contracts/gamification-schema';
import { getIsoWeekBounds } from '../league-engine';
import { buildStandings, resolveLeagueMembership } from './league-support';
import { ensureProfile } from './profile-defaults';
import type { GamificationUseCaseDeps } from './types';

/**
 * Liga da semana atual: aloca o usuário (resolvendo a transição de tier da semana anterior) e
 * devolve a classificação com zonas. Membros alheios saem com id opaco (nunca o `userId`).
 */
export async function getCurrentLeague(
  deps: GamificationUseCaseDeps,
  input: { userId: string }
): Promise<LeagueCohortView> {
  const nowMs = deps.clock.nowMs();
  const profile = await ensureProfile(deps, input.userId, nowMs);
  const { cohort } = await resolveLeagueMembership(deps, input.userId, profile, nowMs);
  const standings = await buildStandings(deps, cohort, input.userId);
  return {
    cohortId: cohort.cohortId,
    weekKey: cohort.weekKey,
    tier: cohort.tier,
    endsAtMs: getIsoWeekBounds(nowMs).endMs,
    standings,
  };
}

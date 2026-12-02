import type { LessonCompletionReward } from '@/contracts/gamification-schema';
import type { SectionDefinition } from '@/contracts/trail-schema';
import {
  applyPlacementTestResult,
  completeLesson as completeTrailLesson,
  computeLessonStatuses,
} from '../../curriculum/trail-progress';
import { awardPracticeHeart } from '../hearts-engine';
import { getIsoWeekKey } from '../league-engine';
import { applyDailyActivity, toLocalDateKey } from '../streak-engine';
import { computeLessonReward, LESSON_PRACTICE_XP } from '../xp-engine';
import { getMyStanding, resolveLeagueMembership } from './league-support';
import { ensureProfile } from './profile-defaults';
import {
  rejected,
  type GamificationUseCaseDeps,
  type IdempotentInput,
  type UseCaseResult,
} from './types';

export interface CompleteLessonInput extends IdempotentInput {
  lessonId: string;
  mode: 'lesson' | 'placement';
  /** Inteiro 0-100. */
  accuracyPercent: number;
  /**
   * Obrigatório (e com `placement_test`) no modo `placement`, onde `lessonId` deve ser o
   * `test_id` do teste. No modo `lesson`, se vier, deve bater com a seção da lição.
   */
  sectionId?: string;
  /**
   * Só vale no modo `lesson` (padrão `true`; `false` = sessão reprovada: sem recompensa nem trilha).
   * No `placement` o servidor ignora e decide por `accuracyPercent >= min_accuracy_percent`.
   */
  passed?: boolean;
}

/** Resultado gravado no ledger (JSON puro). `weekKey` permite reexecutar a liga na semana ORIGINAL. */
interface StoredLessonResult {
  xpAwarded: number;
  gemsAwarded: number;
  /** Ausente em resultados antigos do ledger (tratado como 0). */
  heartsAwarded?: number;
  streak: LessonCompletionReward['streak'];
  weekKey: string;
}

type Located =
  | { ok: true; section: SectionDefinition | null; passedByRule: boolean | null }
  | { ok: false; code: string; message: string };

/** Teto diário (dia local do perfil) de XP de prática: 100 XP = 10 sessões de `LESSON_PRACTICE_XP`. */
export const PRACTICE_DAILY_XP_CAP = 100;
const PRACTICE_DAILY_SLOTS = Math.floor(PRACTICE_DAILY_XP_CAP / LESSON_PRACTICE_XP);

const LOCKED_ERROR = {
  code: 'LESSON_LOCKED',
  message: 'Esta lição ainda está bloqueada: conclua a anterior primeiro.',
} as const;

function locate(catalog: readonly SectionDefinition[], input: CompleteLessonInput): Located {
  if (input.mode === 'placement') {
    const section = catalog.find((s) => s.section_id === input.sectionId);
    const test = section?.placement_test;
    if (!section || !test) {
      return {
        ok: false,
        code: 'UNKNOWN_PLACEMENT',
        message: 'Esta seção não possui teste de nivelamento.',
      };
    }
    if (input.lessonId !== test.test_id) {
      return { ok: false, code: 'UNKNOWN_LESSON', message: 'Teste de nivelamento desconhecido.' };
    }
    return {
      ok: true,
      section,
      passedByRule: input.accuracyPercent >= test.min_accuracy_percent,
    };
  }
  for (const section of catalog) {
    for (const unit of section.units) {
      const lesson = unit.lessons.find((l) => l.lesson_id === input.lessonId);
      if (!lesson) continue;
      if (input.sectionId !== undefined && input.sectionId !== lesson.section_id) {
        return {
          ok: false,
          code: 'SECTION_MISMATCH',
          message: 'A lição não pertence à seção informada.',
        };
      }
      return { ok: true, section, passedByRule: null };
    }
  }
  return { ok: false, code: 'UNKNOWN_LESSON', message: 'Lição desconhecida.' };
}

/**
 * Reivindica uma "cota" de uma só vez no ledger econômico. A cota é um evento `practice_claim`
 * (sem mudar estado) com chave DETERMINÍSTICA e interna: `applyEconomicEvent` é atômico e
 * idempotente por `(userId, chave)`, então só UMA reivindicação vira `applied`; as seguintes veem
 * `duplicate` com o `owner` original. O mesmo `owner` (a chave da requisição) reentrando (retry
 * após queda) continua dono da cota; outro `owner` não.
 */
async function claimOnce(
  deps: GamificationUseCaseDeps,
  userId: string,
  key: string,
  owner: string
): Promise<boolean> {
  const event = await deps.gamification.applyEconomicEvent<never, { owner: string }>(userId, {
    idempotencyKey: key,
    eventType: 'practice_claim',
    payloadHash: key,
    mutate: (profile) => ({ profile, result: { owner } }),
  });
  if (event.status === 'applied') return true;
  if (event.status === 'duplicate') return event.result?.owner === owner;
  return false;
}

/**
 * Teto de XP de prática SEM migration nem consulta ao ledger: usa cotas reivindicadas por
 * `claimOnce`. Dia = data local no fuso do perfil (`streakTimezone`).
 * 1) `practice-lesson:{dia}:{lição}`: 1 prática por lição por dia;
 * 2) `practice-slot:{dia}:{0..9}`: 10 cotas por dia (10 x 10 XP = 100 XP/dia, teto global).
 * Esgotada qualquer cota, a sessão continua `ok`, mas rende 0 XP.
 */
async function claimPractice(
  deps: GamificationUseCaseDeps,
  userId: string,
  lessonId: string,
  day: string,
  owner: string
): Promise<boolean> {
  if (!(await claimOnce(deps, userId, `practice-lesson:${day}:${lessonId}`, owner))) return false;
  for (let slot = 0; slot < PRACTICE_DAILY_SLOTS; slot++) {
    if (await claimOnce(deps, userId, `practice-slot:${day}:${slot}`, owner)) return true;
  }
  return false;
}

/**
 * Conclusão de lição/placement: UMA `applyEconomicEvent` (`lesson_completed`) com XP/gemas (RN),
 * ofensiva (RN05/RN06) e trilha; depois soma o XP na coorte da liga semanal (transação separada,
 * reexecutada de forma idempotente também no caminho `duplicate`).
 *
 * Regras de servidor (anti-fraude):
 * - RN07: lição `locked` (pela trilha do usuário) é recusada com `LESSON_LOCKED`; só vale
 *   `available`, `completed` ou `skipped`. O placement é permitido mesmo com seções anteriores incompletas.
 * - Prática (lição já concluída): XP só 1x por lição por dia local e no máximo 100 XP/dia
 *   (`claimPractice`); além disso a sessão é `ok` com `xpAwarded: 0`. Prática com XP concede +1 coração
 *   (`heartsAwarded`, RN04) na mesma transação.
 * - Nivelamento aprovado paga 50 XP + 20 gemas UMA vez no total por usuário (cota `placement-reward`).
 * - Sessão sem XP (reprovada, placement reprovado, prática além do teto) NÃO aloca na liga, não chama
 *   `addWeeklyXp` e devolve `league` ausente.
 *
 * `reward.league` é a posição ATUAL na coorte no momento da chamada: numa reexecução (`replayed`)
 * ela pode diferir da posição da primeira resposta (outros jogadores pontuaram) e, se a reexecução
 * ocorrer numa semana posterior, descreve a coorte da semana ORIGINAL do evento.
 * `xpAwarded`, `gemsAwarded`, `heartsAwarded` e `streak` são sempre idênticos ao original.
 * O XP semanal da liga de um convidado NÃO migra para a conta (ver `migrateGuestProgress`).
 *
 * Se a transação da liga falhar depois da econômica, a Promise rejeita; reenviar a mesma chave
 * completa a liga sem duplicar XP.
 */
export async function completeLesson(
  deps: GamificationUseCaseDeps,
  input: CompleteLessonInput
): Promise<UseCaseResult<LessonCompletionReward>> {
  if (
    !Number.isInteger(input.accuracyPercent) ||
    input.accuracyPercent < 0 ||
    input.accuracyPercent > 100
  ) {
    return rejected('INVALID_ACCURACY', 'A precisão deve ser um inteiro entre 0 e 100.');
  }
  const located = locate(deps.catalog, input);
  if (!located.ok) return rejected(located.code, located.message);

  const nowMs = deps.clock.nowMs();
  const weekKey = getIsoWeekKey(nowMs);
  const passed = located.passedByRule ?? input.passed ?? true;
  const initialProfile = await ensureProfile(deps, input.userId, nowMs);
  const today = toLocalDateKey(nowMs, initialProfile.streakTimezone);

  // Leitura prévia (otimista) só para decidir se vale reivindicar cotas; a `mutate` revalida
  // tudo sobre o estado travado, então uma corrida nunca concede além do permitido.
  const trailBefore = await deps.trail.getSnapshot(input.userId);
  if (
    input.mode === 'lesson' &&
    computeLessonStatuses(deps.catalog, trailBefore)[input.lessonId] === 'locked'
  ) {
    return rejected(LOCKED_ERROR.code, LOCKED_ERROR.message);
  }
  const isPracticeTry =
    passed && input.mode === 'lesson' && trailBefore.completedLessonIds.includes(input.lessonId);
  const practiceGranted = isPracticeTry
    ? await claimPractice(deps, input.userId, input.lessonId, today, input.idempotencyKey)
    : false;
  const placementGranted =
    passed && input.mode === 'placement'
      ? await claimOnce(deps, input.userId, 'placement-reward', input.idempotencyKey)
      : false;

  const event = await deps.gamification.applyEconomicEvent<
    { code: string; message: string },
    StoredLessonResult
  >(input.userId, {
    idempotencyKey: input.idempotencyKey,
    eventType: 'lesson_completed',
    payloadHash: input.payloadHash,
    mutate: (profile, _owned, trail) => {
      if (
        input.mode === 'lesson' &&
        computeLessonStatuses(deps.catalog, trail)[input.lessonId] === 'locked'
      ) {
        return { error: { ...LOCKED_ERROR } };
      }
      if (!passed) {
        return {
          profile,
          result: {
            xpAwarded: 0,
            gemsAwarded: 0,
            heartsAwarded: 0,
            streak: {
              count: profile.streakCount,
              extended: false,
              freezeConsumed: false,
              broken: false,
            },
            weekKey,
          },
        };
      }

      const alreadyCompleted =
        input.mode === 'lesson' && trail.completedLessonIds.includes(input.lessonId);
      const base = computeLessonReward({
        mode: input.mode,
        alreadyCompleted,
        accuracyPercent: input.accuracyPercent,
        passed,
      });
      const granted =
        input.mode === 'placement' ? placementGranted : !alreadyCompleted || practiceGranted;
      const reward = granted ? base : { xp: 0, gems: 0 };
      const practiceHeart =
        alreadyCompleted && reward.xp > 0 ? awardPracticeHeart(profile, nowMs) : null;

      const daily = applyDailyActivity(profile, nowMs);
      const nextTrail =
        input.mode === 'placement'
          ? applyPlacementTestResult(trail, deps.catalog, input.sectionId ?? '', passed)
          : completeTrailLesson(trail, input.lessonId, input.accuracyPercent);

      return {
        profile: {
          ...profile,
          xpTotal: profile.xpTotal + reward.xp,
          gems: profile.gems + reward.gems,
          ...(practiceHeart
            ? {
                hearts: practiceHeart.state.hearts,
                heartsUpdatedAtMs: practiceHeart.state.heartsUpdatedAtMs,
              }
            : {}),
          streakCount: daily.state.streakCount,
          streakLastActivityDate: daily.state.streakLastActivityDate,
          streakFreezes: daily.state.streakFreezes,
        },
        trail: nextTrail,
        result: {
          xpAwarded: reward.xp,
          gemsAwarded: reward.gems,
          heartsAwarded: practiceHeart?.awarded ? 1 : 0,
          streak: {
            count: daily.state.streakCount,
            extended: daily.extended,
            freezeConsumed: daily.freezeConsumed,
            broken: daily.broken,
          },
          weekKey,
        },
      };
    },
  });

  if (event.status === 'conflict') return { status: 'conflict' };
  if (event.status === 'rejected') return rejected(event.error.code, event.error.message);
  if (event.result === undefined) {
    return rejected('LESSON_REJECTED', 'Não foi possível concluir a lição.');
  }
  const stored = event.result;
  const replayed = event.status === 'duplicate';

  const base = {
    xpAwarded: stored.xpAwarded,
    gemsAwarded: stored.gemsAwarded,
    heartsAwarded: stored.heartsAwarded ?? 0,
    streak: stored.streak,
  };

  // Sem XP não há o que creditar: não aloca na liga nem chama `addWeeklyXp`.
  if (stored.xpAwarded <= 0) return { status: 'ok', replayed, data: base };

  // Reexecução numa semana posterior à do evento original: credita a coorte ORIGINAL, se existir.
  const cohort =
    stored.weekKey === weekKey
      ? (await resolveLeagueMembership(deps, input.userId, event.state.profile, nowMs)).cohort
      : await deps.league.findUserCohort(stored.weekKey, input.userId);
  if (!cohort) return { status: 'ok', replayed, data: base };

  await deps.league.addWeeklyXp(
    cohort.cohortId,
    input.userId,
    stored.xpAwarded,
    nowMs,
    `${input.idempotencyKey}:league:${stored.weekKey}`
  );
  const standing = await getMyStanding(deps, cohort, input.userId);
  const data: LessonCompletionReward = {
    ...base,
    ...(standing
      ? {
          league: {
            weekKey: cohort.weekKey,
            tier: cohort.tier,
            rank: standing.rank,
            zone: standing.zone,
          },
        }
      : {}),
  };
  return { status: 'ok', replayed, data };
}

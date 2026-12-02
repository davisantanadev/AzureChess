import type {
  EconomicEventInput,
  EconomicEventResult,
  EconomicState,
  GamificationProfileDefaults,
  GamificationRepositoryPort,
  TrailProgressRepositoryPort,
} from '../../contracts/gamification-repository-port';
import {
  COHORT_MAX_SIZE,
  GamificationProfileSchema,
  ShopItemIdSchema,
  type GamificationProfile,
  type LeagueTier,
  type ShopItemId,
} from '../../contracts/gamification-schema';
import type {
  IsoWeekKey,
  LeagueCohortEntry,
  LeagueCohortRecord,
  LeagueRepositoryPort,
} from '../../contracts/league-repository-port';
import {
  TrailProgressSnapshotSchema,
  type TrailProgressSnapshot,
} from '../../contracts/trail-schema';

/**
 * Adaptador em memória das portas de gamificação, trilha e liga (testes rápidos e fallback sem banco).
 * Estado volátil por instância. Toda mutação passa por uma seção crítica (fila de promessas),
 * por usuário na economia/trilha e global na liga, e toda leitura/escrita usa cópias defensivas.
 */

/** Mutex simples por chave: executa as tarefas da mesma chave em ordem, uma por vez. */
class KeyedMutex {
  private readonly tails = new Map<string, Promise<unknown>>();

  run<T>(key: string, task: () => Promise<T> | T): Promise<T> {
    const previous = this.tails.get(key) ?? Promise.resolve();
    const result = previous.then(task, task);
    const tail = result.then(
      () => undefined,
      () => undefined
    );
    this.tails.set(key, tail);
    void tail.then(() => {
      if (this.tails.get(key) === tail) this.tails.delete(key);
    });
    return result;
  }
}

interface LedgerEntry {
  eventType: string;
  payloadHash: string;
  xpDelta: number;
  gemsDelta: number;
  result: unknown;
  hasResult: boolean;
}

interface UserRecord {
  profile: GamificationProfile;
  ownedItemIds: ShopItemId[];
  ledger: Map<string, LedgerEntry>;
}

function emptyTrail(): TrailProgressSnapshot {
  return { version: 1, completedLessonIds: [], skippedUnitIds: [], lessonBestAccuracy: {} };
}

function uniq<T>(values: readonly T[]): T[] {
  return [...new Set(values)];
}

/** Únicos e ORDENADOS por id (comparação simples de string: ordem determinística entre adapters). */
function uniqSorted<T extends string>(values: readonly T[]): T[] {
  return uniq(values).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/** Mescla de trilha: união, máximo de precisão e `lastPlayedLessonId` do que chega, se presente. */
function mergeTrail(
  current: TrailProgressSnapshot,
  incoming: TrailProgressSnapshot
): TrailProgressSnapshot {
  const accuracy = { ...current.lessonBestAccuracy };
  for (const [lessonId, value] of Object.entries(incoming.lessonBestAccuracy)) {
    accuracy[lessonId] = Math.max(accuracy[lessonId] ?? 0, value);
  }
  const lastPlayedLessonId = incoming.lastPlayedLessonId ?? current.lastPlayedLessonId;
  return {
    version: 1,
    completedLessonIds: uniqSorted([...current.completedLessonIds, ...incoming.completedLessonIds]),
    skippedUnitIds: uniqSorted([...current.skippedUnitIds, ...incoming.skippedUnitIds]),
    lessonBestAccuracy: accuracy,
    ...(lastPlayedLessonId !== undefined ? { lastPlayedLessonId } : {}),
  };
}

/** Rótulo exibido na liga por este adapter (não há nomes de usuário em memória). */
export const IN_MEMORY_DISPLAY_NAME = 'Convidado';

export interface InMemoryRepositories {
  gamification: GamificationRepositoryPort;
  trail: TrailProgressRepositoryPort;
  league: LeagueRepositoryPort;
}

export function createInMemoryRepositories(): InMemoryRepositories {
  const users = new Map<string, UserRecord>();
  const trails = new Map<string, TrailProgressSnapshot>();
  const userMutex = new KeyedMutex();

  const readTrail = (userId: string): TrailProgressSnapshot => {
    const stored = structuredClone(trails.get(userId) ?? emptyTrail());
    return {
      ...stored,
      completedLessonIds: uniqSorted(stored.completedLessonIds),
      skippedUnitIds: uniqSorted(stored.skippedUnitIds),
    };
  };

  const stateOf = (userId: string, record: UserRecord): EconomicState => ({
    profile: structuredClone(record.profile),
    ownedItemIds: uniqSorted(record.ownedItemIds),
    trail: readTrail(userId),
  });

  const gamification: GamificationRepositoryPort = {
    async getProfile(userId) {
      const record = users.get(userId);
      return record ? structuredClone(record.profile) : null;
    },

    createProfileIfMissing(userId, defaults: GamificationProfileDefaults) {
      return userMutex.run(userId, () => {
        const existing = users.get(userId);
        if (existing) return structuredClone(existing.profile);
        const profile = GamificationProfileSchema.parse(defaults);
        users.set(userId, { profile, ownedItemIds: [], ledger: new Map() });
        return structuredClone(profile);
      });
    },

    async listOwnedItems(userId) {
      return uniqSorted(users.get(userId)?.ownedItemIds ?? []);
    },

    applyEconomicEvent<TError, TResult>(
      userId: string,
      event: EconomicEventInput<TError, TResult>
    ): Promise<EconomicEventResult<TError, TResult>> {
      return userMutex.run(userId, (): EconomicEventResult<TError, TResult> => {
        if (typeof event.idempotencyKey !== 'string' || event.idempotencyKey.length === 0) {
          throw new Error('idempotencyKey é obrigatória e não pode ser vazia.');
        }
        const record = users.get(userId);
        if (!record) {
          throw new Error('Perfil de gamificação inexistente para o usuário.');
        }

        const prior = record.ledger.get(event.idempotencyKey);
        if (prior) {
          if (prior.eventType !== event.eventType || prior.payloadHash !== event.payloadHash) {
            return { status: 'conflict', state: stateOf(userId, record) };
          }
          return {
            status: 'duplicate',
            state: stateOf(userId, record),
            xpDelta: prior.xpDelta,
            gemsDelta: prior.gemsDelta,
            ...(prior.hasResult ? { result: structuredClone(prior.result) as TResult } : {}),
          };
        }

        const before = stateOf(userId, record);
        const outcome = event.mutate(before.profile, before.ownedItemIds, before.trail);
        if ('error' in outcome) {
          return { status: 'rejected', state: stateOf(userId, record), error: outcome.error };
        }

        // Valida tudo antes de gravar qualquer coisa: falha aqui deixa o estado intacto.
        const newProfile = GamificationProfileSchema.parse(outcome.profile);
        const newTrail = outcome.trail
          ? mergeTrail(
              readTrail(userId),
              TrailProgressSnapshotSchema.parse(structuredClone(outcome.trail))
            )
          : undefined;
        const newOwned = outcome.ownedItemIds
          ? uniqSorted(outcome.ownedItemIds.map((id) => ShopItemIdSchema.parse(id)))
          : undefined;
        const hasResult = outcome.result !== undefined && outcome.result !== null;
        const result = hasResult ? structuredClone(outcome.result) : undefined;

        const xpDelta = newProfile.xpTotal - record.profile.xpTotal;
        const gemsDelta = newProfile.gems - record.profile.gems;

        record.profile = newProfile;
        if (newOwned) record.ownedItemIds = newOwned;
        if (newTrail) trails.set(userId, newTrail);
        record.ledger.set(event.idempotencyKey, {
          eventType: event.eventType,
          payloadHash: event.payloadHash,
          xpDelta,
          gemsDelta,
          result,
          hasResult,
        });

        return {
          status: 'applied',
          state: stateOf(userId, record),
          xpDelta,
          gemsDelta,
          ...(hasResult ? { result: structuredClone(result) as TResult } : {}),
        };
      });
    },
  };

  const trail: TrailProgressRepositoryPort = {
    async getSnapshot(userId) {
      return readTrail(userId);
    },

    mergeSnapshot(userId, snapshot) {
      return userMutex.run(userId, () => {
        const incoming = TrailProgressSnapshotSchema.parse(structuredClone(snapshot));
        const merged = mergeTrail(readTrail(userId), incoming);
        trails.set(userId, merged);
        return structuredClone(merged);
      });
    },
  };

  // --- Liga: uma seção crítica global (a alocação olha várias coortes da semana). ---
  const leagueMutex = new KeyedMutex();
  const LEAGUE_LOCK = 'league';
  const cohorts: LeagueCohortRecord[] = [];
  const members = new Map<string, Map<string, LeagueCohortEntry>>();
  const appliedXpKeys = new Set<string>();

  const league: LeagueRepositoryPort = {
    findOrCreateOpenCohort(weekKey: IsoWeekKey, tier: LeagueTier, userId: string, nowMs: number) {
      return leagueMutex.run(LEAGUE_LOCK, () => {
        const mine = cohorts.find(
          (c) => c.weekKey === weekKey && members.get(c.cohortId)?.has(userId)
        );
        if (mine) return structuredClone(mine);

        let target = cohorts.find(
          (c) =>
            c.weekKey === weekKey &&
            c.tier === tier &&
            (members.get(c.cohortId)?.size ?? 0) < COHORT_MAX_SIZE
        );
        if (!target) {
          target = { cohortId: `cohort-${cohorts.length + 1}`, weekKey, tier };
          cohorts.push(target);
          members.set(target.cohortId, new Map());
        }
        // O repositório em memória não conhece a tabela de usuários (nomes ficam no Better Auth):
        // todo membro aparece como "Convidado". NUNCA expor o userId como nome a terceiros.
        members.get(target.cohortId)!.set(userId, {
          userId,
          displayName: IN_MEMORY_DISPLAY_NAME,
          weeklyXp: 0,
          updatedAtMs: nowMs,
        });
        return structuredClone(target);
      });
    },

    async findUserCohort(weekKey, userId) {
      const found = cohorts.find(
        (c) => c.weekKey === weekKey && members.get(c.cohortId)?.has(userId)
      );
      return found ? structuredClone(found) : null;
    },

    addWeeklyXp(cohortId, userId, delta, nowMs, idempotencyKey) {
      return leagueMutex.run(LEAGUE_LOCK, () => {
        if (!Number.isInteger(delta) || delta < 0) {
          throw new Error('delta de XP semanal deve ser um inteiro >= 0.');
        }
        if (typeof idempotencyKey !== 'string' || idempotencyKey.length === 0) {
          throw new Error('idempotencyKey é obrigatória e não pode ser vazia.');
        }
        const ledgerKey = `${userId}\u0000${idempotencyKey}`;
        if (appliedXpKeys.has(ledgerKey)) return;
        const entry = members.get(cohortId)?.get(userId);
        if (!entry) throw new Error('Usuário não é membro da coorte.');
        appliedXpKeys.add(ledgerKey);
        entry.weeklyXp += delta;
        entry.updatedAtMs = nowMs;
      });
    },

    async listCohortEntries(cohortId) {
      return structuredClone([...(members.get(cohortId)?.values() ?? [])]);
    },
  };

  return { gamification, trail, league };
}

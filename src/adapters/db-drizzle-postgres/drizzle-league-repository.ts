import { and, asc, eq, sql } from 'drizzle-orm';
import {
  COHORT_MAX_SIZE,
  IsoWeekKeySchema,
  LeagueTierSchema,
  type IsoWeekKey,
  type LeagueCohortEntry,
  type LeagueCohortRecord,
  type LeagueRepositoryPort,
  type LeagueTier,
} from '@/contracts';
import type { Db } from './client';
import { leagueCohorts, leagueMemberships, leagueXpEvents, users } from './schema';

const UNIQUE_VIOLATION = '23505';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reconhece 23505 do postgres-js, do PGlite e embrulhado em `DrizzleQueryError.cause`. */
export function isUniqueViolation(error: unknown): boolean {
  // drizzle 0.45 embrulha o erro do driver em `DrizzleQueryError` (`cause`).
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current; depth += 1) {
    if ((current as { code?: unknown }).code === UNIQUE_VIOLATION) return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/** Rótulo público de quem não tem nome próprio (convidado, nome vazio ou usuário ausente). */
export const GUEST_DISPLAY_NAME = 'Convidado';

/**
 * Nome exibido no ranking. Privacidade: NUNCA devolve o `userId` (nem e-mail); convidados
 * (`isAnonymous`) e nomes vazios viram "Convidado".
 */
export function toDisplayName(name: string | null, isAnonymous: boolean | null): string {
  const trimmed = name?.trim() ?? '';
  if (isAnonymous !== false || trimmed === '') return GUEST_DISPLAY_NAME;
  return trimmed;
}

function toRecord(row: { id: string; weekKey: string; tier: string }): LeagueCohortRecord {
  return {
    cohortId: row.id,
    weekKey: row.weekKey as IsoWeekKey,
    tier: row.tier as LeagueTier,
  };
}

export class DrizzleLeagueRepository implements LeagueRepositoryPort {
  constructor(private readonly db: Db) {}

  /**
   * Teto de 30 sob concorrência: dentro da transação toma `pg_advisory_xact_lock` por
   * `(week_key, tier)`. Todo INSERT em `league_memberships` passa por aqui, então, com a trava,
   * a contagem + inserção de um grupo é serial: ninguém vê a contagem de outro "em voo".
   * A trava é solta no COMMIT/ROLLBACK. Locks de grupos diferentes não se bloqueiam.
   * Rede de segurança: `UNIQUE (user_id, week_key)` impede o mesmo usuário em duas coortes na
   * semana (ex.: chamadas concorrentes do MESMO usuário com tiers diferentes, que usam travas
   * distintas); nesse caso a tx perde com 23505 e é repetida uma vez, lendo a coorte vencedora.
   */
  async findOrCreateOpenCohort(
    weekKey: IsoWeekKey,
    tier: LeagueTier,
    userId: string,
    nowMs: number
  ): Promise<LeagueCohortRecord> {
    IsoWeekKeySchema.parse(weekKey);
    LeagueTierSchema.parse(tier);
    if (!Number.isFinite(nowMs)) throw new Error('nowMs inválido.');
    try {
      return await this.allocate(weekKey, tier, userId, nowMs);
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      return this.allocate(weekKey, tier, userId, nowMs);
    }
  }

  private allocate(
    weekKey: IsoWeekKey,
    tier: LeagueTier,
    userId: string,
    nowMs: number
  ): Promise<LeagueCohortRecord> {
    return this.db.transaction(async (rawTx) => {
      const tx = rawTx as unknown as Db;
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`league:${weekKey}:${tier}`}, 0))`
      );

      const mine = await this.findUserCohortWith(tx, weekKey, userId);
      if (mine) return mine;

      const [open] = await tx
        .select({ id: leagueCohorts.id, weekKey: leagueCohorts.weekKey, tier: leagueCohorts.tier })
        .from(leagueCohorts)
        .leftJoin(leagueMemberships, eq(leagueMemberships.cohortId, leagueCohorts.id))
        .where(and(eq(leagueCohorts.weekKey, weekKey), eq(leagueCohorts.tier, tier)))
        .groupBy(leagueCohorts.id)
        .having(sql`count(${leagueMemberships.userId}) < ${COHORT_MAX_SIZE}`)
        .orderBy(asc(leagueCohorts.createdAt), asc(leagueCohorts.id))
        .limit(1);

      let cohort = open;
      if (!cohort) {
        const [created] = await tx.insert(leagueCohorts).values({ weekKey, tier }).returning();
        if (!created) throw new Error('Falha ao criar coorte.');
        cohort = created;
      }
      // joined_at/updated_at do relógio injetado (desempate do ranking), não do banco.
      const at = new Date(nowMs);
      await tx
        .insert(leagueMemberships)
        .values({ cohortId: cohort.id, userId, weekKey, joinedAt: at, updatedAt: at });
      return toRecord(cohort);
    });
  }

  findUserCohort(weekKey: IsoWeekKey, userId: string): Promise<LeagueCohortRecord | null> {
    return this.findUserCohortWith(this.db, weekKey, userId);
  }

  private async findUserCohortWith(
    conn: Db,
    weekKey: IsoWeekKey,
    userId: string
  ): Promise<LeagueCohortRecord | null> {
    const [row] = await conn
      .select({ id: leagueCohorts.id, weekKey: leagueCohorts.weekKey, tier: leagueCohorts.tier })
      .from(leagueMemberships)
      .innerJoin(leagueCohorts, eq(leagueCohorts.id, leagueMemberships.cohortId))
      .where(and(eq(leagueMemberships.userId, userId), eq(leagueMemberships.weekKey, weekKey)))
      .limit(1);
    return row ? toRecord(row) : null;
  }

  async addWeeklyXp(
    cohortId: string,
    userId: string,
    delta: number,
    nowMs: number,
    idempotencyKey: string
  ): Promise<void> {
    if (!Number.isInteger(delta) || delta < 0) {
      throw new Error(`delta inválido (${delta}): deve ser inteiro >= 0.`);
    }
    if (!Number.isFinite(nowMs)) throw new Error('nowMs inválido.');
    if (idempotencyKey.length === 0) throw new Error('idempotencyKey é obrigatória.');
    // Ordem: valida entrada -> idempotência (INSERT do ledger) -> associação (UPDATE; falha
    // desfaz o ledger). Uma chave repetida de não-membro, portanto, só falha na 1a vez.

    // `cohort_id` é uuid: um id malformado nunca é de uma coorte existente (evita erro 22P02).
    if (!UUID_RE.test(cohortId)) throw new Error('Usuário não é membro da coorte.');

    await this.db.transaction(async (rawTx) => {
      const tx = rawTx as unknown as Db;
      // A PK (user_id, idempotency_key) serializa chaves iguais: o 2o INSERT espera o commit do
      // 1o e então não insere nada (DO NOTHING) -> sem soma dupla.
      const inserted = await tx
        .insert(leagueXpEvents)
        .values({ userId, idempotencyKey, cohortId, delta })
        .onConflictDoNothing()
        .returning({ key: leagueXpEvents.idempotencyKey });
      if (inserted.length === 0) return;

      const updated = await tx
        .update(leagueMemberships)
        .set({
          weeklyXp: sql`${leagueMemberships.weeklyXp} + ${delta}`,
          updatedAt: new Date(nowMs),
        })
        .where(and(eq(leagueMemberships.cohortId, cohortId), eq(leagueMemberships.userId, userId)))
        .returning({ userId: leagueMemberships.userId });
      // Não-membro: lança e o ROLLBACK desfaz o registro de idempotência acima.
      if (updated.length === 0) {
        throw new Error('Usuário não é membro da coorte.');
      }
    });
  }

  async listCohortEntries(cohortId: string): Promise<LeagueCohortEntry[]> {
    if (!UUID_RE.test(cohortId)) return [];
    const rows = await this.db
      .select({
        userId: leagueMemberships.userId,
        weeklyXp: leagueMemberships.weeklyXp,
        updatedAt: leagueMemberships.updatedAt,
        name: users.name,
        isAnonymous: users.isAnonymous,
      })
      .from(leagueMemberships)
      .leftJoin(users, eq(users.id, leagueMemberships.userId))
      .where(eq(leagueMemberships.cohortId, cohortId))
      .orderBy(asc(leagueMemberships.userId))
      .limit(COHORT_MAX_SIZE);
    return rows.map((r) => ({
      userId: r.userId,
      displayName: toDisplayName(r.name, r.isAnonymous),
      weeklyXp: r.weeklyXp,
      updatedAtMs: r.updatedAt.getTime(),
    }));
  }
}

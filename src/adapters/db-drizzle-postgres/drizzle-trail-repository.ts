import { eq, sql } from 'drizzle-orm';
import {
  TrailProgressSnapshotSchema,
  type TrailProgressRepositoryPort,
  type TrailProgressSnapshot,
} from '@/contracts';
import type { Db } from './client';
import { userSkippedUnits, userTrailProgress, userTrailState } from './schema';

/** Ordem determinística por id (code units, independente da collation do banco). */
export const byId = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Lê o snapshot da trilha do usuário usando `conn` (banco ou `tx`). */
export async function readTrailSnapshot(conn: Db, userId: string): Promise<TrailProgressSnapshot> {
  const lessons = await conn
    .select()
    .from(userTrailProgress)
    .where(eq(userTrailProgress.userId, userId));
  const skipped = await conn
    .select({ unitId: userSkippedUnits.unitId })
    .from(userSkippedUnits)
    .where(eq(userSkippedUnits.userId, userId));
  const [state] = await conn
    .select()
    .from(userTrailState)
    .where(eq(userTrailState.userId, userId))
    .limit(1);

  const snapshot: TrailProgressSnapshot = {
    version: 1,
    completedLessonIds: lessons
      .filter((l) => l.completedAt !== null)
      .map((l) => l.lessonId)
      .sort(byId),
    skippedUnitIds: skipped.map((s) => s.unitId).sort(byId),
    lessonBestAccuracy: Object.fromEntries(
      lessons.filter((l) => l.bestAccuracy !== null).map((l) => [l.lessonId, l.bestAccuracy!])
    ),
  };
  if (state?.lastPlayedLessonId) snapshot.lastPlayedLessonId = state.lastPlayedLessonId;
  return snapshot;
}

/**
 * Trava por usuário, a PRIMEIRA a ser tomada em toda transação que escreve estado do usuário
 * (`applyEconomicEvent` e `mergeSnapshot`). ORDEM ÚNICA DE LOCKS (evita deadlock 40P01):
 *   1. advisory `user:<id>`  ->  2. linha do perfil (`FOR UPDATE`)  ->  3. linhas de trilha /
 *   inventário, sempre em ordem crescente de id.
 * A trava da liga (`league:<semana>:<tier>`) vive em transação própria e nunca é aninhada
 * com a do usuário. Solta no COMMIT/ROLLBACK.
 */
export async function lockUser(conn: Db, userId: string): Promise<void> {
  await conn.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`user:${userId}`}, 0))`);
}

/**
 * Mescla (SEMPRE união, nunca remove) `incoming` ao progresso do usuário, dentro de `conn`.
 * `current` é o snapshot já lido sob `lockUser`: só as lições/unidades que MUDAM são gravadas
 * (menos escrita, menos versões de linha e locks), com linhas ordenadas por id. Precisão = max;
 * `lastPlayedLessonId` do `incoming` sobrescreve quando presente, senão mantém o existente.
 */
export async function mergeTrailSnapshot(
  conn: Db,
  userId: string,
  incoming: TrailProgressSnapshot,
  current: TrailProgressSnapshot
): Promise<void> {
  const doneBefore = new Set(current.completedLessonIds);
  const completedNow = new Set(incoming.completedLessonIds);
  const lessonIds = new Set([...completedNow, ...Object.keys(incoming.lessonBestAccuracy)]);
  const changed = [...lessonIds]
    .filter((id) => {
      const newlyDone = completedNow.has(id) && !doneBefore.has(id);
      const inAcc = incoming.lessonBestAccuracy[id];
      const curAcc = current.lessonBestAccuracy[id];
      const betterAcc = inAcc !== undefined && (curAcc === undefined || inAcc > curAcc);
      return newlyDone || betterAcc;
    })
    .sort(byId);
  if (changed.length > 0) {
    const now = new Date();
    await conn
      .insert(userTrailProgress)
      .values(
        changed.map((lessonId) => ({
          userId,
          lessonId,
          bestAccuracy: incoming.lessonBestAccuracy[lessonId] ?? null,
          completedAt: completedNow.has(lessonId) ? now : null,
        }))
      )
      .onConflictDoUpdate({
        target: [userTrailProgress.userId, userTrailProgress.lessonId],
        set: {
          bestAccuracy: sql`greatest(${userTrailProgress.bestAccuracy}, excluded.best_accuracy)`,
          completedAt: sql`coalesce(${userTrailProgress.completedAt}, excluded.completed_at)`,
        },
      });
  }
  const skippedBefore = new Set(current.skippedUnitIds);
  const skipped = [...new Set(incoming.skippedUnitIds)].filter((id) => !skippedBefore.has(id));
  skipped.sort(byId);
  if (skipped.length > 0) {
    await conn
      .insert(userSkippedUnits)
      .values(skipped.map((unitId) => ({ userId, unitId })))
      .onConflictDoNothing();
  }
  if (
    incoming.lastPlayedLessonId !== undefined &&
    incoming.lastPlayedLessonId !== current.lastPlayedLessonId
  ) {
    await conn
      .insert(userTrailState)
      .values({ userId, lastPlayedLessonId: incoming.lastPlayedLessonId })
      .onConflictDoUpdate({
        target: userTrailState.userId,
        set: { lastPlayedLessonId: incoming.lastPlayedLessonId },
      });
  }
}

export class DrizzleTrailProgressRepository implements TrailProgressRepositoryPort {
  constructor(private readonly db: Db) {}

  getSnapshot(userId: string): Promise<TrailProgressSnapshot> {
    return readTrailSnapshot(this.db, userId);
  }

  async mergeSnapshot(
    userId: string,
    snapshot: TrailProgressSnapshot
  ): Promise<TrailProgressSnapshot> {
    const valid = TrailProgressSnapshotSchema.parse(snapshot);
    return this.db.transaction(async (tx) => {
      const conn = tx as unknown as Db;
      await lockUser(conn, userId);
      const current = await readTrailSnapshot(conn, userId);
      await mergeTrailSnapshot(conn, userId, valid, current);
      return readTrailSnapshot(conn, userId);
    });
  }
}

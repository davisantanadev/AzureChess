import { and, eq } from 'drizzle-orm';
import {
  GamificationProfileSchema,
  ShopItemIdSchema,
  TrailProgressSnapshotSchema,
  type EconomicEventInput,
  type EconomicEventResult,
  type EconomicState,
  type GamificationProfile,
  type GamificationProfileDefaults,
  type GamificationRepositoryPort,
  type ShopItemId,
} from '@/contracts';
import type { Db } from './client';
import { byId, lockUser, mergeTrailSnapshot, readTrailSnapshot } from './drizzle-trail-repository';
import { gamificationEvents, userGamificationProfiles, userInventoryItems } from './schema';

type ProfileRow = typeof userGamificationProfiles.$inferSelect;

function rowToProfile(row: ProfileRow): GamificationProfile {
  return {
    xpTotal: row.xpTotal,
    gems: row.gems,
    hearts: row.hearts,
    heartsUpdatedAtMs: row.heartsUpdatedAtMs,
    isPremium: row.isPremium,
    streakCount: row.streakCount,
    streakLastActivityDate: row.streakLastActivityDate,
    streakTimezone: row.streakTimezone,
    streakFreezes: row.streakFreezes,
    equippedBoardTheme: row.equippedBoardTheme as GamificationProfile['equippedBoardTheme'],
    leagueTier: row.leagueTier as GamificationProfile['leagueTier'],
    leagueWeekKey: row.leagueWeekKey,
  };
}

function profileToValues(userId: string, p: GamificationProfile) {
  return {
    userId,
    xpTotal: p.xpTotal,
    gems: p.gems,
    hearts: p.hearts,
    heartsUpdatedAtMs: p.heartsUpdatedAtMs,
    isPremium: p.isPremium,
    streakCount: p.streakCount,
    streakLastActivityDate: p.streakLastActivityDate,
    streakTimezone: p.streakTimezone,
    streakFreezes: p.streakFreezes,
    equippedBoardTheme: p.equippedBoardTheme,
    leagueTier: p.leagueTier,
    leagueWeekKey: p.leagueWeekKey,
  };
}

async function readOwnedItems(conn: Db, userId: string): Promise<ShopItemId[]> {
  const rows = await conn
    .select({ itemId: userInventoryItems.itemId })
    .from(userInventoryItems)
    .where(eq(userInventoryItems.userId, userId));
  return rows.map((r) => r.itemId as ShopItemId).sort(byId);
}

async function readState(conn: Db, userId: string, profile: GamificationProfile) {
  const state: EconomicState = {
    profile,
    ownedItemIds: await readOwnedItems(conn, userId),
    trail: await readTrailSnapshot(conn, userId),
  };
  return state;
}

export class DrizzleGamificationRepository implements GamificationRepositoryPort {
  constructor(private readonly db: Db) {}

  async getProfile(userId: string): Promise<GamificationProfile | null> {
    const [row] = await this.db
      .select()
      .from(userGamificationProfiles)
      .where(eq(userGamificationProfiles.userId, userId))
      .limit(1);
    return row ? rowToProfile(row) : null;
  }

  async createProfileIfMissing(
    userId: string,
    defaults: GamificationProfileDefaults
  ): Promise<GamificationProfile> {
    const valid = GamificationProfileSchema.parse(defaults);
    await this.db
      .insert(userGamificationProfiles)
      .values(profileToValues(userId, valid))
      .onConflictDoNothing();
    const profile = await this.getProfile(userId);
    if (!profile) throw new Error('Perfil não encontrado após createProfileIfMissing.');
    return profile;
  }

  listOwnedItems(userId: string): Promise<ShopItemId[]> {
    return readOwnedItems(this.db, userId);
  }

  /**
   * Concorrência: a linha do perfil é travada com `SELECT ... FOR UPDATE`, o que serializa TODOS
   * os eventos do mesmo usuário. Como a chave de idempotência é escopada por usuário, duas
   * requisições com a mesma chave sempre disputam a mesma trava: a segunda espera o commit da
   * primeira, enxerga o ledger gravado e devolve `'duplicate'`. A PK composta do ledger é a
   * rede de segurança (falha o INSERT e desfaz a transação se algo furar a trava).
   *
   * Ordem de locks (única, compartilhada com `mergeSnapshot`; ver `lockUser`): advisory do
   * usuário -> perfil `FOR UPDATE` -> linhas de inventário/trilha em ordem de id. Só o que
   * mudou em relação ao estado anterior é gravado.
   */
  async applyEconomicEvent<TError = unknown, TResult = unknown>(
    userId: string,
    event: EconomicEventInput<TError, TResult>
  ): Promise<EconomicEventResult<TError, TResult>> {
    if (event.idempotencyKey.length === 0) throw new Error('idempotencyKey é obrigatória.');
    return this.db.transaction(async (rawTx) => {
      const tx = rawTx as unknown as Db;
      await lockUser(tx, userId);

      const [locked] = await tx
        .select()
        .from(userGamificationProfiles)
        .where(eq(userGamificationProfiles.userId, userId))
        .for('update');
      if (!locked) {
        throw new Error('Perfil inexistente para o usuário; chame createProfileIfMissing antes.');
      }
      const before = rowToProfile(locked);

      const [existing] = await tx
        .select()
        .from(gamificationEvents)
        .where(
          and(
            eq(gamificationEvents.userId, userId),
            eq(gamificationEvents.idempotencyKey, event.idempotencyKey)
          )
        )
        .limit(1);

      if (existing) {
        const state = await readState(tx, userId, before);
        if (existing.eventType !== event.eventType || existing.payloadHash !== event.payloadHash) {
          return { status: 'conflict', state };
        }
        return {
          status: 'duplicate',
          state,
          xpDelta: existing.xpDelta,
          gemsDelta: existing.gemsDelta,
          ...(existing.resultJson !== null && existing.resultJson !== undefined
            ? { result: existing.resultJson as TResult }
            : {}),
        };
      }

      const beforeState = await readState(tx, userId, before);
      const outcome = event.mutate(before, beforeState.ownedItemIds, beforeState.trail);
      if ('error' in outcome) {
        return { status: 'rejected', state: beforeState, error: outcome.error };
      }

      const profile = GamificationProfileSchema.parse(outcome.profile);
      const trail = outcome.trail ? TrailProgressSnapshotSchema.parse(outcome.trail) : undefined;
      const owned = outcome.ownedItemIds
        ? [...new Set(outcome.ownedItemIds.map((id) => ShopItemIdSchema.parse(id)))]
        : undefined;
      const xpDelta = profile.xpTotal - before.xpTotal;
      const gemsDelta = profile.gems - before.gems;

      await tx
        .update(userGamificationProfiles)
        .set({ ...profileToValues(userId, profile), updatedAt: new Date() })
        .where(eq(userGamificationProfiles.userId, userId));

      if (owned) {
        const current = new Set(beforeState.ownedItemIds);
        const next = new Set(owned);
        const toAdd = owned.filter((id) => !current.has(id));
        toAdd.sort(byId);
        if (toAdd.length > 0) {
          await tx
            .insert(userInventoryItems)
            .values(toAdd.map((itemId) => ({ userId, itemId })))
            .onConflictDoNothing();
        }
        for (const itemId of [...current].sort(byId)) {
          if (!next.has(itemId)) {
            await tx
              .delete(userInventoryItems)
              .where(
                and(eq(userInventoryItems.userId, userId), eq(userInventoryItems.itemId, itemId))
              );
          }
        }
      }
      if (trail) await mergeTrailSnapshot(tx, userId, trail, beforeState.trail);

      await tx.insert(gamificationEvents).values({
        userId,
        idempotencyKey: event.idempotencyKey,
        eventType: event.eventType,
        payloadHash: event.payloadHash,
        resultJson: outcome.result === undefined ? null : outcome.result,
        xpDelta,
        gemsDelta,
      });

      return {
        status: 'applied',
        state: await readState(tx, userId, profile),
        xpDelta,
        gemsDelta,
        ...(outcome.result !== undefined ? { result: outcome.result } : {}),
      };
    });
  }
}

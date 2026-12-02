import {
  MAX_STREAK_FREEZES,
  DEFAULT_BOARD_THEME,
  type GamificationProfile,
  type ShopItemId,
} from '@/contracts/gamification-schema';
import {
  TrailProgressSnapshotSchema,
  type SectionDefinition,
  type TrailProgressSnapshot,
} from '@/contracts/trail-schema';
import { ensureProfile } from './profile-defaults';
import { rejected, type GamificationUseCaseDeps, type UseCaseResult } from './types';

export interface MigrationOutcome {
  /** `false` quando não havia nada a migrar (convidado sem perfil/progresso). */
  migrated: boolean;
  xpMigrated: number;
  gemsMigrated: number;
  completedLessonIds: number;
}

export interface MigrateGuestInput {
  /** Usuário anônimo de origem. Vem do hook do Better Auth, NUNCA de uma requisição HTTP. */
  fromUserId: string;
  /** Conta de destino (sessão autenticada). */
  toUserId: string;
  /**
   * Como o convidado virou conta (anti-Sybil): `sign-up` = conta NOVA (migra trilha, XP, gemas,
   * streak e itens); `sign-in` = conta JÁ EXISTENTE (migra SÓ a trilha: sem XP/gemas/itens/streak).
   */
  kind: 'sign-up' | 'sign-in';
  /** Snapshot do `localStorage` (opcional); validado e filtrado pelo catálogo. */
  localSnapshot?: unknown;
  /** Hash estável do `localSnapshot` (obrigatório quando ele vem): torna a importação idempotente. */
  localPayloadHash?: string;
}

const EMPTY_OUTCOME: MigrationOutcome = {
  migrated: false,
  xpMigrated: 0,
  gemsMigrated: 0,
  completedLessonIds: 0,
};

/** Mantém só ids que existem no catálogo (um snapshot adulterado não injeta progresso fantasma). */
export function sanitizeTrailSnapshot(
  snapshot: TrailProgressSnapshot,
  catalog: readonly SectionDefinition[]
): TrailProgressSnapshot {
  const lessonIds = new Set<string>();
  const unitIds = new Set<string>();
  for (const section of catalog) {
    for (const unit of section.units) {
      unitIds.add(unit.unit_id);
      for (const lesson of unit.lessons) lessonIds.add(lesson.lesson_id);
    }
  }
  const accuracy: Record<string, number> = {};
  for (const [lessonId, value] of Object.entries(snapshot.lessonBestAccuracy)) {
    if (lessonIds.has(lessonId)) accuracy[lessonId] = value;
  }
  const last = snapshot.lastPlayedLessonId;
  return {
    version: 1,
    completedLessonIds: [...new Set(snapshot.completedLessonIds.filter((id) => lessonIds.has(id)))],
    skippedUnitIds: [...new Set(snapshot.skippedUnitIds.filter((id) => unitIds.has(id)))],
    lessonBestAccuracy: accuracy,
    ...(last !== undefined && lessonIds.has(last) ? { lastPlayedLessonId: last } : {}),
  };
}

/** Une os dois perfis: ofensiva do maior streak; freezes somados com teto; resto da conta preservado. */
function mergeProfiles(
  target: GamificationProfile,
  guest: GamificationProfile,
  ownedAfter: readonly ShopItemId[]
): GamificationProfile {
  const guestWins =
    guest.streakCount > target.streakCount ||
    (guest.streakCount === target.streakCount &&
      (guest.streakLastActivityDate ?? '') > (target.streakLastActivityDate ?? ''));
  const streak = guestWins ? guest : target;
  const guestTheme = guest.equippedBoardTheme;
  const themeOwned =
    guestTheme === DEFAULT_BOARD_THEME || (ownedAfter as readonly string[]).includes(guestTheme);
  return {
    ...target,
    xpTotal: target.xpTotal + guest.xpTotal,
    gems: target.gems + guest.gems,
    streakCount: streak.streakCount,
    streakLastActivityDate: streak.streakLastActivityDate,
    streakTimezone: streak.streakTimezone,
    streakFreezes: Math.min(MAX_STREAK_FREEZES, target.streakFreezes + guest.streakFreezes),
    equippedBoardTheme:
      target.equippedBoardTheme === DEFAULT_BOARD_THEME && themeOwned
        ? guestTheme
        : target.equippedBoardTheme,
  };
}

/**
 * Importa o snapshot do `localStorage` na trilha da conta autenticada. Idempotente por conteúdo
 * (chave `migrate-local:${hash}`); não concede XP/gemas. Retorna quantas lições o snapshot tinha.
 */
export async function importLocalTrailSnapshot(
  deps: GamificationUseCaseDeps,
  input: { userId: string; snapshot: unknown; payloadHash: string }
): Promise<UseCaseResult<{ completedLessonIds: number }>> {
  const parsed = TrailProgressSnapshotSchema.safeParse(input.snapshot);
  if (!parsed.success) {
    return rejected('INVALID_SNAPSHOT', 'O progresso local é inválido e não foi importado.');
  }
  const clean = sanitizeTrailSnapshot(parsed.data, deps.catalog);
  await ensureProfile(deps, input.userId, deps.clock.nowMs());
  const event = await deps.gamification.applyEconomicEvent<never, { completedLessonIds: number }>(
    input.userId,
    {
      idempotencyKey: `migrate-local:${input.payloadHash}`,
      eventType: 'local_trail_import',
      payloadHash: input.payloadHash,
      mutate: (profile) => ({
        profile,
        trail: clean,
        result: { completedLessonIds: clean.completedLessonIds.length },
      }),
    }
  );
  if (event.status === 'conflict') return { status: 'conflict' };
  if (event.status === 'rejected' || event.result === undefined) {
    return rejected('IMPORT_REJECTED', 'Não foi possível importar o progresso local.');
  }
  return { status: 'ok', replayed: event.status === 'duplicate', data: event.result };
}

/**
 * Convidado -> conta, idempotente (`migrate-guest:${fromUserId}` no ledger do destino).
 * - `kind: 'sign-up'` (conta nova): soma o XP/gemas do convidado UMA vez, une trilha (máximo de
 *   precisão), itens e freezes (com teto) e fica com o maior streak.
 * - `kind: 'sign-in'` (conta existente): migra SÓ a trilha; nada de XP/gemas/itens/streak, para que
 *   criar convidados descartáveis e "entrar" numa conta não sirva para transferir recompensas.
 * O XP SEMANAL da liga do convidado NÃO migra (a coorte é por usuário e semana); só o `xpTotal`.
 * Se houver `localSnapshot`, importa-o em seguida (idempotente por hash).
 */
export async function migrateGuestProgress(
  deps: GamificationUseCaseDeps,
  input: MigrateGuestInput
): Promise<UseCaseResult<MigrationOutcome>> {
  if (input.fromUserId === input.toUserId) {
    return rejected('SAME_USER', 'Origem e destino da migração são o mesmo usuário.');
  }
  if (input.localSnapshot !== undefined && !input.localPayloadHash) {
    return rejected('INVALID_SNAPSHOT', 'Hash do progresso local ausente.');
  }
  const nowMs = deps.clock.nowMs();

  const guestProfile = await deps.gamification.getProfile(input.fromUserId);
  let outcome: MigrationOutcome = EMPTY_OUTCOME;
  let replayed = false;

  if (guestProfile) {
    const [guestItems, guestTrail] = await Promise.all([
      deps.gamification.listOwnedItems(input.fromUserId),
      deps.trail.getSnapshot(input.fromUserId),
    ]);
    await ensureProfile(deps, input.toUserId, nowMs);
    const key = `migrate-guest:${input.fromUserId}`;
    const event = await deps.gamification.applyEconomicEvent<never, MigrationOutcome>(
      input.toUserId,
      {
        idempotencyKey: key,
        eventType: 'guest_migration',
        payloadHash: key,
        mutate: (profile, owned, trail) => {
          if (input.kind === 'sign-in') {
            return {
              profile,
              trail: guestTrail,
              result: {
                migrated: true,
                xpMigrated: 0,
                gemsMigrated: 0,
                completedLessonIds: new Set([
                  ...trail.completedLessonIds,
                  ...guestTrail.completedLessonIds,
                ]).size,
              },
            };
          }
          const ownedAfter = [...new Set([...owned, ...guestItems])].sort() as ShopItemId[];
          return {
            profile: mergeProfiles(profile, guestProfile, ownedAfter),
            ownedItemIds: ownedAfter,
            trail: guestTrail,
            result: {
              migrated: true,
              xpMigrated: guestProfile.xpTotal,
              gemsMigrated: guestProfile.gems,
              completedLessonIds: new Set([
                ...trail.completedLessonIds,
                ...guestTrail.completedLessonIds,
              ]).size,
            },
          };
        },
      }
    );
    if (event.status === 'conflict') return { status: 'conflict' };
    if (event.status === 'rejected' || event.result === undefined) {
      return rejected('MIGRATION_REJECTED', 'Não foi possível migrar o progresso do convidado.');
    }
    outcome = event.result;
    replayed = event.status === 'duplicate';
  }

  if (input.localSnapshot !== undefined && input.localPayloadHash) {
    const local = await importLocalTrailSnapshot(deps, {
      userId: input.toUserId,
      snapshot: input.localSnapshot,
      payloadHash: input.localPayloadHash,
    });
    if (local.status !== 'ok') return local;
    replayed = guestProfile ? replayed && local.replayed : local.replayed;
    outcome = { ...outcome, migrated: true };
  }

  return { status: 'ok', replayed, data: outcome };
}

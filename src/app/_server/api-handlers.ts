import { z } from 'zod';
import { BoardThemeIdSchema, ShopItemIdSchema } from '@/contracts/gamification-schema';
import { TrailProgressSnapshotSchema } from '@/contracts/trail-schema';
import { MAX_HEARTS, MAX_STREAK_FREEZES } from '@/contracts/gamification-schema';
import {
  SHOP_CATALOG,
  completeLessonSession,
  equip,
  getCurrentLeague,
  getProfileView,
  importLocalTrailSnapshot,
  purchase,
  recordMistake,
} from '@/core';
import {
  createMutationHandler,
  createReadHandler,
  idempotencyKeyField,
  type ApiDeps,
  type ApiHandler,
} from './api-http';

/**
 * Fábricas dos Route Handlers finos. Nenhuma lê `userId` do corpo/URL: ele vem da sessão.
 * Os `route.ts` apenas ligam estas fábricas ao container (`api-deps.ts`).
 */

const ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/;
const idText = (label: string) =>
  z
    .string({ message: `${label} deve ser um texto.` })
    .regex(ID_REGEX, `${label} inválido: use até 64 letras, números, "_" ou "-".`);

const keyOnly = z.strictObject({ idempotencyKey: idempotencyKeyField });

const completeLessonBody = z
  .strictObject({
    lessonId: idText('lessonId'),
    mode: z.enum(['lesson', 'placement'], { message: 'mode deve ser "lesson" ou "placement".' }),
    accuracyPercent: z
      .number({ message: 'accuracyPercent deve ser um número inteiro.' })
      .int('accuracyPercent deve ser um número inteiro.')
      .min(0, 'accuracyPercent deve estar entre 0 e 100.')
      .max(100, 'accuracyPercent deve estar entre 0 e 100.'),
    sectionId: idText('sectionId').optional(),
    passed: z.boolean({ message: 'passed deve ser verdadeiro ou falso.' }).optional(),
    idempotencyKey: idempotencyKeyField,
  })
  .refine((body) => body.mode !== 'placement' || body.sectionId !== undefined, {
    message: 'sectionId é obrigatório no teste de nivelamento.',
    path: ['sectionId'],
  });

const purchaseBody = z.strictObject({
  itemId: ShopItemIdSchema,
  idempotencyKey: idempotencyKeyField,
});

const equipBody = z.strictObject({
  themeId: BoardThemeIdSchema,
  idempotencyKey: idempotencyKeyField,
});

const MAX_SNAPSHOT_ITEMS = 500;
const migrateBody = z.strictObject({
  snapshot: TrailProgressSnapshotSchema.refine(
    (s) =>
      s.completedLessonIds.length <= MAX_SNAPSHOT_ITEMS &&
      s.skippedUnitIds.length <= MAX_SNAPSHOT_ITEMS &&
      Object.keys(s.lessonBestAccuracy).length <= MAX_SNAPSHOT_ITEMS,
    { message: 'Progresso local grande demais.' }
  ),
  idempotencyKey: idempotencyKeyField,
});

/** GET /api/gamification/profile */
export function createProfileHandler(deps: ApiDeps): ApiHandler {
  return createReadHandler(deps, {
    route: 'GET /api/gamification/profile',
    run: ({ services, userId }) => getProfileView(services, { userId }),
  });
}

/** POST /api/progress/migrate-guest  { snapshot } — idempotente por conteúdo (sem chave). */
export function createMigrateGuestHandler(deps: ApiDeps): ApiHandler {
  return createMutationHandler(deps, {
    route: 'POST /api/progress/migrate-guest',
    schema: migrateBody,
    keyMode: 'none',
    run: ({ services, userId, body, payloadHash }) =>
      importLocalTrailSnapshot(services, { userId, snapshot: body.snapshot, payloadHash }),
  });
}

/** POST /api/lessons/complete */
export function createCompleteLessonHandler(deps: ApiDeps): ApiHandler {
  return createMutationHandler(deps, {
    route: 'POST /api/lessons/complete',
    schema: completeLessonBody,
    run: ({ services, userId, body, idempotencyKey, payloadHash }) =>
      completeLessonSession(services, {
        userId,
        idempotencyKey,
        payloadHash,
        lessonId: body.lessonId,
        mode: body.mode,
        accuracyPercent: body.accuracyPercent,
        ...(body.sectionId !== undefined ? { sectionId: body.sectionId } : {}),
        ...(body.passed !== undefined ? { passed: body.passed } : {}),
      }),
  });
}

/** POST /api/lessons/mistake */
export function createMistakeHandler(deps: ApiDeps): ApiHandler {
  return createMutationHandler(deps, {
    route: 'POST /api/lessons/mistake',
    schema: keyOnly,
    run: ({ services, userId, idempotencyKey, payloadHash }) =>
      recordMistake(services, { userId, idempotencyKey, payloadHash }),
  });
}

/** GET /api/shop: catálogo + saldo/inventário do usuário. */
export function createShopHandler(deps: ApiDeps): ApiHandler {
  return createReadHandler(deps, {
    route: 'GET /api/shop',
    run: async ({ services, userId }) => {
      const view = await getProfileView(services, { userId });
      return {
        items: SHOP_CATALOG.map((item) => ({
          ...item,
          owned: !item.consumable && view.ownedItemIds.includes(item.id),
        })),
        gems: view.gems,
        hearts: view.hearts,
        maxHearts: MAX_HEARTS,
        streakFreezes: view.streak.freezes,
        maxStreakFreezes: MAX_STREAK_FREEZES,
        ownedItemIds: view.ownedItemIds,
        equippedBoardTheme: view.equippedBoardTheme,
        isPremium: view.isPremium,
      };
    },
  });
}

/** POST /api/shop/purchase  { itemId } */
export function createPurchaseHandler(deps: ApiDeps): ApiHandler {
  return createMutationHandler(deps, {
    route: 'POST /api/shop/purchase',
    schema: purchaseBody,
    run: ({ services, userId, body, idempotencyKey, payloadHash }) =>
      purchase(services, { userId, idempotencyKey, payloadHash, itemId: body.itemId }),
  });
}

/** POST /api/shop/equip  { themeId } */
export function createEquipHandler(deps: ApiDeps): ApiHandler {
  return createMutationHandler(deps, {
    route: 'POST /api/shop/equip',
    schema: equipBody,
    run: ({ services, userId, body, idempotencyKey, payloadHash }) =>
      equip(services, { userId, idempotencyKey, payloadHash, themeId: body.themeId }),
  });
}

/** GET /api/leagues/current */
export function createCurrentLeagueHandler(deps: ApiDeps): ApiHandler {
  return createReadHandler(deps, {
    route: 'GET /api/leagues/current',
    run: ({ services, userId }) => getCurrentLeague(services, { userId }),
  });
}

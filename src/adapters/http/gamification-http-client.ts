import { z } from 'zod';
import {
  BoardThemeIdSchema,
  LeagueCohortViewSchema,
  LeagueTierSchema,
  LessonCompletionRewardSchema,
  ShopItemIdSchema,
  ShopItemSchema,
  TrailProgressSnapshotSchema,
  type LeagueCohortView,
  type BoardThemeId,
  type LessonCompletionReward,
  type ShopItemId,
  type TrailProgressSnapshot,
} from '@/contracts';

/**
 * Cliente HTTP tipado das APIs `/api/*` (Bloco 4). Toda resposta é validada com Zod; o `userId`
 * nunca trafega (vem da sessão por cookie same-origin). Chaves de idempotência vão no header
 * `Idempotency-Key` (o servidor aplica o prefixo interno `c:`).
 */

/** Resultado de uma chamada: sucesso, recusa de regra (422) ou indisponibilidade (rede/5xx/401/...). */
export type GamificationHttpResult<T> =
  | { ok: true; data: T }
  | { ok: false; kind: 'rule'; code: string; message: string }
  | { ok: false; kind: 'unavailable'; message: string; status?: number };

/** Erro lançado pelas consultas (`fetch*`): `status` ausente = falha de rede/validação. */
export class GamificationHttpError extends Error {
  readonly status: number | undefined;
  readonly code: string | undefined;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = 'GamificationHttpError';
    this.status = status;
    this.code = code;
  }
}

const nonNegInt = z.number().int().min(0);

export const ProfileResponseSchema = z.object({
  xpTotal: nonNegInt,
  gems: nonNegInt,
  hearts: nonNegInt,
  maxHearts: nonNegInt,
  nextRefillInMs: nonNegInt.nullable(),
  isPremium: z.boolean(),
  streak: z.object({
    count: nonNegInt,
    atRisk: z.boolean(),
    wouldUseFreeze: z.boolean(),
    freezes: nonNegInt,
    maxFreezes: nonNegInt,
    timezone: z.string(),
  }),
  equippedBoardTheme: BoardThemeIdSchema,
  ownedItemIds: z.array(ShopItemIdSchema),
  leagueTier: LeagueTierSchema,
});
export type ProfileResponse = z.infer<typeof ProfileResponseSchema>;

export const ShopResponseSchema = z.object({
  items: z.array(ShopItemSchema.extend({ owned: z.boolean() })),
  gems: nonNegInt,
  hearts: nonNegInt,
  maxHearts: nonNegInt,
  streakFreezes: nonNegInt,
  maxStreakFreezes: nonNegInt,
  ownedItemIds: z.array(ShopItemIdSchema),
  equippedBoardTheme: BoardThemeIdSchema,
  isPremium: z.boolean(),
});
export type ShopResponse = z.infer<typeof ShopResponseSchema>;

export const HeartsResponseSchema = z.object({
  hearts: nonNegInt,
  maxHearts: nonNegInt,
  nextRefillInMs: nonNegInt.nullable(),
  isPremium: z.boolean(),
});
export type HeartsResponse = z.infer<typeof HeartsResponseSchema>;

export const PurchaseResponseSchema = z.object({
  itemId: z.string(),
  gemsSpent: nonNegInt,
  gems: nonNegInt,
  hearts: nonNegInt,
  streakFreezes: nonNegInt,
  ownedItemIds: z.array(ShopItemIdSchema),
});
export type PurchaseResponse = z.infer<typeof PurchaseResponseSchema>;

export const EquipResponseSchema = z.object({ equippedBoardTheme: BoardThemeIdSchema });
export type EquipResponse = z.infer<typeof EquipResponseSchema>;

const ErrorBodySchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

const UNAVAILABLE = 'Não foi possível falar com o servidor agora.';

export interface GamificationHttpClientOptions {
  fetchImpl?: typeof fetch;
  /** Prefixo da origem (vazio = mesma origem). */
  baseUrl?: string;
}

type CallInit = { method: 'GET' } | { method: 'POST'; body: unknown; idempotencyKey?: string };

export function createGamificationHttpClient(options: GamificationHttpClientOptions = {}) {
  const baseUrl = options.baseUrl ?? '';

  async function call<T>(
    path: string,
    schema: z.ZodType<T>,
    init: CallInit
  ): Promise<GamificationHttpResult<T>> {
    const doFetch = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    const headers: Record<string, string> = { Accept: 'application/json' };
    let body: string | undefined;
    if (init.method === 'POST') {
      headers['Content-Type'] = 'application/json';
      if (init.idempotencyKey) headers['Idempotency-Key'] = init.idempotencyKey;
      body = JSON.stringify(init.body);
    }
    let response: Response;
    try {
      response = await doFetch(`${baseUrl}${path}`, {
        method: init.method,
        headers,
        credentials: 'same-origin',
        cache: 'no-store',
        ...(body !== undefined ? { body } : {}),
      });
    } catch {
      return { ok: false, kind: 'unavailable', message: UNAVAILABLE };
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch {
      json = undefined;
    }

    if (response.ok) {
      const parsed = schema.safeParse(json);
      if (!parsed.success) {
        return {
          ok: false,
          kind: 'unavailable',
          status: response.status,
          message: 'Resposta inesperada do servidor.',
        };
      }
      return { ok: true, data: parsed.data };
    }

    const errorBody = ErrorBodySchema.safeParse(json);
    if (response.status === 422 && errorBody.success) {
      return {
        ok: false,
        kind: 'rule',
        code: errorBody.data.error.code,
        message: errorBody.data.error.message,
      };
    }
    // 400/401/409/413/415/429/5xx: não é regra de negócio; o cliente trata como indisponível.
    return {
      ok: false,
      kind: 'unavailable',
      status: response.status,
      message: errorBody.success ? errorBody.data.error.message : UNAVAILABLE,
    };
  }

  /** Versão para `useQuery`: lança `GamificationHttpError` (com `status`) em qualquer falha. */
  async function query<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    const result = await call(path, schema, { method: 'GET' });
    if (result.ok) return result.data;
    if (result.kind === 'rule') throw new GamificationHttpError(result.message, 422, result.code);
    throw new GamificationHttpError(result.message, result.status);
  }

  return {
    fetchProfile: (): Promise<ProfileResponse> =>
      query('/api/gamification/profile', ProfileResponseSchema),
    fetchCurrentLeague: (): Promise<LeagueCohortView> =>
      query('/api/leagues/current', LeagueCohortViewSchema),
    fetchShop: (): Promise<ShopResponse> => query('/api/shop', ShopResponseSchema),
    fetchProgress: (): Promise<TrailProgressSnapshot> =>
      query('/api/progress', TrailProgressSnapshotSchema),

    getProfile: (): Promise<GamificationHttpResult<ProfileResponse>> =>
      call('/api/gamification/profile', ProfileResponseSchema, { method: 'GET' }),

    completeLesson: (input: {
      idempotencyKey: string;
      lessonId: string;
      mode: 'lesson' | 'placement';
      accuracyPercent: number;
      sectionId?: string;
    }): Promise<GamificationHttpResult<LessonCompletionReward>> => {
      const { idempotencyKey, ...body } = input;
      return call('/api/lessons/complete', LessonCompletionRewardSchema, {
        method: 'POST',
        body,
        idempotencyKey,
      });
    },

    recordMistake: (input: {
      idempotencyKey: string;
    }): Promise<GamificationHttpResult<HeartsResponse>> =>
      call('/api/lessons/mistake', HeartsResponseSchema, {
        method: 'POST',
        body: {},
        idempotencyKey: input.idempotencyKey,
      }),

    purchase: (input: {
      idempotencyKey: string;
      itemId: ShopItemId;
    }): Promise<GamificationHttpResult<PurchaseResponse>> =>
      call('/api/shop/purchase', PurchaseResponseSchema, {
        method: 'POST',
        body: { itemId: input.itemId },
        idempotencyKey: input.idempotencyKey,
      }),

    equip: (input: {
      idempotencyKey: string;
      themeId: BoardThemeId;
    }): Promise<GamificationHttpResult<EquipResponse>> =>
      call('/api/shop/equip', EquipResponseSchema, {
        method: 'POST',
        body: { themeId: input.themeId },
        idempotencyKey: input.idempotencyKey,
      }),

    /** Idempotente por conteúdo: sem chave de idempotência. */
    migrateGuestProgress: (
      snapshot: TrailProgressSnapshot
    ): Promise<GamificationHttpResult<unknown>> =>
      call('/api/progress/migrate-guest', z.unknown(), { method: 'POST', body: { snapshot } }),
  };
}

export type GamificationHttpClient = ReturnType<typeof createGamificationHttpClient>;

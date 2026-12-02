import type { QueryClient } from '@tanstack/react-query';
import {
  GamificationHttpError,
  type GamificationHttpClient,
  type GamificationHttpResult,
  type ProfileResponse,
} from '@/adapters/http/gamification-http-client';
import { economyQueryKeys, queryKeys } from '@/app/_client/query-keys';
import { MAX_HEARTS, type TrailProgressSnapshot } from '@/contracts';
import type {
  LessonGamificationPort,
  LessonGamificationResult,
  LessonHeartsState,
} from '@/features/lesson-player/lesson-player-types';

type Api = Pick<
  GamificationHttpClient,
  'getProfile' | 'completeLesson' | 'recordMistake' | 'purchase'
>;

const PROFILE_STALE_TIME_MS = 30_000;

/** Carrega o resultado de falha original por dentro do `queryFn` (que precisa lançar). */
class FailedProfile extends GamificationHttpError {
  constructor(readonly result: Exclude<GamificationHttpResult<ProfileResponse>, { ok: true }>) {
    super(result.message);
  }
}

/** Href da lição concluída mais recente (para praticar e ganhar +1 coração, RN04), ou `null`. */
export function getPracticeHref(snapshot: TrailProgressSnapshot): string | null {
  const { completedLessonIds, lastPlayedLessonId } = snapshot;
  const lessonId =
    lastPlayedLessonId !== undefined && completedLessonIds.includes(lastPlayedLessonId)
      ? lastPlayedLessonId
      : completedLessonIds[completedLessonIds.length - 1];
  return lessonId === undefined ? null : `/aprender/licao/${encodeURIComponent(lessonId)}`;
}

/**
 * Implementa a `LessonGamificationPort` sobre o cliente HTTP (Composition Root). Invalida as
 * queries de economia após cada mutação bem-sucedida; sem `queryClient` (testes/SSR) só chama a API.
 */
export function createLessonGamificationPort(deps: {
  api: Api;
  queryClient: QueryClient | null;
  /** Lido a cada acesso (a trilha local muda durante a sessão). */
  getPracticeHref: () => string | null;
}): LessonGamificationPort {
  const { api, queryClient } = deps;

  const invalidate = (): void => {
    if (!queryClient) return;
    for (const queryKey of economyQueryKeys) void queryClient.invalidateQueries({ queryKey });
  };

  /** Perfil via cache do TanStack Query (mesma key do HUD, `staleTime`): evita GET extra. */
  const readProfile = async (): Promise<GamificationHttpResult<ProfileResponse>> => {
    if (!queryClient) return api.getProfile();
    try {
      const data = await queryClient.fetchQuery({
        queryKey: queryKeys.profile,
        staleTime: PROFILE_STALE_TIME_MS,
        queryFn: async () => {
          const result = await api.getProfile();
          if (!result.ok) throw new FailedProfile(result);
          return result.data;
        },
      });
      return { ok: true, data };
    } catch (error) {
      if (error instanceof FailedProfile) return error.result;
      return { ok: false, kind: 'unavailable', message: 'Servidor indisponível.' };
    }
  };

  const settle = <T>(result: GamificationHttpResult<T>): LessonGamificationResult<T> => {
    if (result.ok) invalidate();
    return result;
  };

  return {
    get practiceHref() {
      return deps.getPracticeHref();
    },

    async getHearts() {
      const result = await readProfile();
      if (!result.ok) return result;
      const { hearts, maxHearts, nextRefillInMs, isPremium } = result.data;
      return { ok: true, data: { hearts, maxHearts, nextRefillInMs, isPremium } };
    },

    async recordMistake(input) {
      return settle(await api.recordMistake(input));
    },

    async completeLesson(input) {
      return settle(await api.completeLesson(input));
    },

    async refillHeartsWithGems(input) {
      const bought = await api.purchase({
        idempotencyKey: input.idempotencyKey,
        itemId: 'heart_refill',
      });
      if (!bought.ok) return bought;
      invalidate();
      const profile = await api.getProfile();
      if (profile.ok) {
        const { hearts, maxHearts, nextRefillInMs, isPremium } = profile.data;
        return { ok: true, data: { hearts, maxHearts, nextRefillInMs, isPremium } };
      }
      // A compra já valeu; sem o perfil usamos o que a própria compra devolveu.
      const fallback: LessonHeartsState = {
        hearts: bought.data.hearts,
        maxHearts: MAX_HEARTS,
        nextRefillInMs: null,
        isPremium: false,
      };
      return { ok: true, data: fallback };
    },
  };
}

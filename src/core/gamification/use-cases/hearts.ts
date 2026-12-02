import { MAX_HEARTS } from '@/contracts/gamification-schema';
import { consumeHeart } from '../hearts-engine';
import { ensureProfile } from './profile-defaults';
import {
  rejected,
  type GamificationUseCaseDeps,
  type IdempotentInput,
  type UseCaseResult,
} from './types';

export interface HeartsStatus {
  hearts: number;
  maxHearts: number;
  /** Ms até o próximo coração (relativo ao instante do evento); `null` se cheio ou Premium. */
  nextRefillInMs: number | null;
  isPremium: boolean;
}

/** RN03: um erro em lição consome 1 coração (Premium não consome). Sem corações: `NO_HEARTS`. */
export async function recordMistake(
  deps: GamificationUseCaseDeps,
  input: IdempotentInput
): Promise<UseCaseResult<HeartsStatus>> {
  const nowMs = deps.clock.nowMs();
  await ensureProfile(deps, input.userId, nowMs);
  const event = await deps.gamification.applyEconomicEvent<
    { code: string; message: string },
    HeartsStatus
  >(input.userId, {
    idempotencyKey: input.idempotencyKey,
    eventType: 'lesson_mistake',
    payloadHash: input.payloadHash,
    mutate: (profile) => {
      const consumed = consumeHeart(profile, nowMs);
      if (!consumed.ok) {
        return { error: { code: consumed.code, message: 'Você ficou sem corações.' } };
      }
      const { hearts, heartsUpdatedAtMs } = consumed.state;
      return {
        profile: { ...profile, hearts, heartsUpdatedAtMs },
        result: {
          hearts,
          maxHearts: MAX_HEARTS,
          nextRefillInMs: consumed.nextRefillInMs,
          isPremium: profile.isPremium,
        },
      };
    },
  });
  if (event.status === 'conflict') return { status: 'conflict' };
  if (event.status === 'rejected') return rejected(event.error.code, event.error.message);
  if (event.result === undefined) {
    return rejected('MISTAKE_REJECTED', 'Não foi possível registrar o erro.');
  }
  return { status: 'ok', replayed: event.status === 'duplicate', data: event.result };
}

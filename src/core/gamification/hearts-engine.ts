import { MAX_HEARTS, type GamificationProfile } from '@/contracts/gamification-schema';

/** RN04: 1 coração a cada 4h. */
export const HEART_REFILL_INTERVAL_MS = 4 * 60 * 60 * 1000;

/** Custo padrão, em gemas, da recarga completa de corações. */
export const DEFAULT_HEART_REFILL_COST_GEMS = 350;

export type HeartsState = Pick<
  GamificationProfile,
  'hearts' | 'heartsUpdatedAtMs' | 'isPremium' | 'gems'
>;

export interface RegenerationResult {
  readonly state: HeartsState;
  /** Quantos corações voltaram nesta chamada. */
  readonly regenerated: number;
  /** Ms até o próximo coração; `null` quando cheio ou premium. */
  readonly nextRefillInMs: number | null;
}

export type ConsumeHeartResult =
  | { readonly ok: true; readonly state: HeartsState; readonly nextRefillInMs: number | null }
  | { readonly ok: false; readonly code: 'NO_HEARTS' };

export type RefillHeartsResult =
  | { readonly ok: true; readonly state: HeartsState }
  | { readonly ok: false; readonly code: 'HEARTS_FULL' | 'INSUFFICIENT_GEMS' | 'PREMIUM' };

export interface PracticeHeartResult {
  readonly state: HeartsState;
  /** `false` quando já estava cheio (ou premium): nada foi concedido. */
  readonly awarded: boolean;
}

function assertValidNow(nowMs: number): void {
  if (!Number.isFinite(nowMs) || nowMs < 0) {
    throw new RangeError(
      `nowMs deve ser um instante finito em ms >= 0; recebido ${String(nowMs)}.`
    );
  }
}

/**
 * Regeneração sem cron (RN04). Avança `heartsUpdatedAtMs` só pelos intervalos inteiros
 * consumidos, preservando o residual. Ao encher, o relógio reinicia em `nowMs`.
 * Relógio para trás (`nowMs < heartsUpdatedAtMs`): não regenera, estado intacto; com parciais,
 * `nextRefillInMs` = INTERVALO - (now - âncora), ou seja, inclui o deslocamento (âncora 10h à frente => 14h).
 * `nowMs` não finito ou negativo lança `RangeError`.
 * Premium (RN03): sempre cheio, sem recarga pendente.
 */
export function computeRegeneratedHearts(state: HeartsState, nowMs: number): RegenerationResult {
  assertValidNow(nowMs);
  if (state.isPremium) {
    return {
      state: { ...state, hearts: MAX_HEARTS, heartsUpdatedAtMs: nowMs },
      regenerated: Math.max(0, MAX_HEARTS - state.hearts),
      nextRefillInMs: null,
    };
  }
  if (state.hearts >= MAX_HEARTS) {
    return {
      state: { ...state, hearts: MAX_HEARTS, heartsUpdatedAtMs: nowMs },
      regenerated: 0,
      nextRefillInMs: null,
    };
  }
  const elapsed = Math.max(0, nowMs - state.heartsUpdatedAtMs);
  const intervals = Math.floor(elapsed / HEART_REFILL_INTERVAL_MS);
  const hearts = Math.min(MAX_HEARTS, state.hearts + intervals);
  if (hearts >= MAX_HEARTS) {
    return {
      state: { ...state, hearts, heartsUpdatedAtMs: nowMs },
      regenerated: hearts - state.hearts,
      nextRefillInMs: null,
    };
  }
  const heartsUpdatedAtMs = state.heartsUpdatedAtMs + intervals * HEART_REFILL_INTERVAL_MS;
  const sinceAnchor = nowMs - heartsUpdatedAtMs;
  return {
    state: { ...state, hearts, heartsUpdatedAtMs },
    regenerated: intervals,
    nextRefillInMs: HEART_REFILL_INTERVAL_MS - sinceAnchor,
  };
}

/** RN03: erro em lição consome 1 coração (premium não consome). Regenera antes. */
export function consumeHeart(state: HeartsState, nowMs: number): ConsumeHeartResult {
  const regen = computeRegeneratedHearts(state, nowMs);
  if (state.isPremium) return { ok: true, state: regen.state, nextRefillInMs: null };
  if (regen.state.hearts <= 0) return { ok: false, code: 'NO_HEARTS' };
  // Se estava cheio, o relógio começa agora; com relógio para trás ancora em max(âncora, now)
  // para não adiantar a regeneração quando o relógio voltar ao normal.
  const wasFull = state.hearts >= MAX_HEARTS;
  const anchor = wasFull ? Math.max(state.heartsUpdatedAtMs, nowMs) : regen.state.heartsUpdatedAtMs;
  const next: HeartsState = {
    ...regen.state,
    hearts: regen.state.hearts - 1,
    heartsUpdatedAtMs: anchor,
  };
  const sinceAnchor = nowMs - anchor;
  return { ok: true, state: next, nextRefillInMs: HEART_REFILL_INTERVAL_MS - sinceAnchor };
}

/**
 * RN04: compra de recarga completa com gemas. Ordem de validação (decisão): premium
 * (`PREMIUM`) > já cheio após regenerar (`HEARTS_FULL`) > saldo (`INSUFFICIENT_GEMS`).
 * `costGems` inválido (não inteiro positivo) é erro de programação: lança `RangeError`.
 */
export function refillHeartsByGems(
  state: HeartsState,
  nowMs: number,
  costGems: number = DEFAULT_HEART_REFILL_COST_GEMS
): RefillHeartsResult {
  if (!Number.isInteger(costGems) || costGems <= 0) {
    throw new RangeError('costGems deve ser um inteiro positivo.');
  }
  if (state.isPremium) return { ok: false, code: 'PREMIUM' };
  const regen = computeRegeneratedHearts(state, nowMs).state;
  if (regen.hearts >= MAX_HEARTS) return { ok: false, code: 'HEARTS_FULL' };
  if (regen.gems < costGems) return { ok: false, code: 'INSUFFICIENT_GEMS' };
  return {
    ok: true,
    state: {
      ...regen,
      hearts: MAX_HEARTS,
      heartsUpdatedAtMs: nowMs,
      gems: regen.gems - costGems,
    },
  };
}

/** RN04: sessão de "Praticar Erros" concede +1 coração (teto MAX_HEARTS), regenerando antes. */
export function awardPracticeHeart(state: HeartsState, nowMs: number): PracticeHeartResult {
  const regen = computeRegeneratedHearts(state, nowMs).state;
  if (state.isPremium || regen.hearts >= MAX_HEARTS) return { state: regen, awarded: false };
  const hearts = regen.hearts + 1;
  // Ao encher, o relógio reinicia agora; senão preserva o residual acumulado.
  const heartsUpdatedAtMs = hearts >= MAX_HEARTS ? nowMs : regen.heartsUpdatedAtMs;
  return { state: { ...regen, hearts, heartsUpdatedAtMs }, awarded: true };
}

import { DEFAULT_STREAK_TIMEZONE, type GamificationProfile } from '@/contracts/gamification-schema';

export type StreakState = Pick<
  GamificationProfile,
  'streakCount' | 'streakLastActivityDate' | 'streakTimezone' | 'streakFreezes'
>;

export interface DailyActivityResult {
  readonly state: StreakState;
  /** A ofensiva cresceu (ou começou) nesta chamada. */
  readonly extended: boolean;
  /** Um Streak Freeze cobriu 1 dia de ausência (RN06). */
  readonly freezeConsumed: boolean;
  /** A ofensiva foi quebrada e reiniciada em 1. */
  readonly broken: boolean;
}

function assertValidNow(nowMs: number): void {
  if (!Number.isFinite(nowMs) || nowMs < 0) {
    throw new RangeError(
      `nowMs deve ser um instante finito em ms >= 0; recebido ${String(nowMs)}.`
    );
  }
}

export function isValidTimeZone(ianaTimezone: string): boolean {
  if (ianaTimezone.trim() === '') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: ianaTimezone });
    return true;
  } catch {
    return false;
  }
}

/** Data civil `YYYY-MM-DD` de `nowMs` no fuso IANA; fuso inválido usa o padrão (sem lançar). */
export function toLocalDateKey(nowMs: number, ianaTimezone: string): string {
  const timeZone = isValidTimeZone(ianaTimezone) ? ianaTimezone : DEFAULT_STREAK_TIMEZONE;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    calendar: 'iso8601',
    numberingSystem: 'latn',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(nowMs));
  const pick = (type: string): string => parts.find((p) => p.type === type)?.value ?? '';
  return `${pick('year').padStart(4, '0')}-${pick('month')}-${pick('day')}`;
}

function keyToUtcDays(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1) / 86_400_000;
}

/** Dias civis de `fromKey` até `toKey` (negativo se `toKey` for anterior). Via `Date.UTC`: sem DST. */
export function diffLocalDays(fromKey: string, toKey: string): number {
  return Math.round(keyToUtcDays(toKey) - keyToUtcDays(fromKey));
}

/**
 * RN05/RN06: registra atividade do dia no fuso do usuário.
 * - sem atividade anterior: count 1; mesmo dia: idempotente; +1 dia: count + 1;
 * - +2 dias (pulou exatamente 1) com freeze: consome 1 freeze e count + 1;
 * - demais casos (+2 sem freeze, ou >= +3): quebra e reinicia em 1. Decisão (plano): com +3 dias
 *   NÃO se gastam 2 freezes; freeze cobre só 1 dia de ausência;
 * - diff negativo (relógio/fuso voltou): idempotente, nunca quebra.
 */
export function applyDailyActivity(state: StreakState, nowMs: number): DailyActivityResult {
  assertValidNow(nowMs);
  const today = toLocalDateKey(nowMs, state.streakTimezone);
  const last = state.streakLastActivityDate;
  const idle = { extended: false, freezeConsumed: false, broken: false };

  if (last === null) {
    return {
      state: { ...state, streakCount: 1, streakLastActivityDate: today },
      extended: true,
      freezeConsumed: false,
      broken: false,
    };
  }
  const diff = diffLocalDays(last, today);
  if (diff <= 0) return { state, ...idle };
  if (diff === 1) {
    return {
      state: { ...state, streakCount: state.streakCount + 1, streakLastActivityDate: today },
      extended: true,
      freezeConsumed: false,
      broken: false,
    };
  }
  if (diff === 2 && state.streakFreezes >= 1) {
    return {
      state: {
        ...state,
        streakCount: state.streakCount + 1,
        streakLastActivityDate: today,
        streakFreezes: state.streakFreezes - 1,
      },
      extended: true,
      freezeConsumed: true,
      broken: false,
    };
  }
  return {
    state: { ...state, streakCount: 1, streakLastActivityDate: today },
    extended: false,
    freezeConsumed: false,
    broken: true,
  };
}

export interface EffectiveStreak {
  /** Ofensiva a exibir agora (0 se já quebrada). */
  readonly count: number;
  /** Ainda não jogou hoje e a ofensiva vence se não jogar (diff 1). */
  readonly atRisk: boolean;
  /** Ausência de 1 dia cobrida por freeze na próxima atividade (diff 2 com freeze). */
  readonly wouldUseFreeze: boolean;
}

/**
 * Leitura pura da ofensiva "efetiva" sem registrar atividade (para o perfil não mostrar ofensiva
 * já quebrada). Sem atividade anterior: 0. diff <= 0: count atual (diff 1 => atRisk). diff 2 com
 * freeze: count atual e wouldUseFreeze. diff 2 sem freeze ou >= 3: 0. `nowMs` inválido lança `RangeError`.
 */
export function getEffectiveStreak(state: StreakState, nowMs: number): EffectiveStreak {
  assertValidNow(nowMs);
  const last = state.streakLastActivityDate;
  if (last === null) return { count: 0, atRisk: false, wouldUseFreeze: false };
  const diff = diffLocalDays(last, toLocalDateKey(nowMs, state.streakTimezone));
  if (diff <= 0) return { count: state.streakCount, atRisk: false, wouldUseFreeze: false };
  if (diff === 1) return { count: state.streakCount, atRisk: true, wouldUseFreeze: false };
  if (diff === 2 && state.streakFreezes >= 1) {
    return { count: state.streakCount, atRisk: false, wouldUseFreeze: true };
  }
  return { count: 0, atRisk: false, wouldUseFreeze: false };
}

import { diffLocalDays, isValidTimeZone, toLocalDateKey } from '../streak-engine';
import { ensureProfile } from './profile-defaults';
import {
  rejected,
  type GamificationUseCaseDeps,
  type IdempotentInput,
  type UseCaseResult,
} from './types';

export interface TimezoneUpdateOutcome {
  /** Fuso IANA canônico gravado no perfil. */
  timezone: string;
}

interface RuleError {
  code: string;
  message: string;
}

/** Só nomes IANA (`Area/Local`, `UTC`, `Etc/GMT+3`); recusa offsets crus (`+03:00`, `-0300`). */
const IANA_NAME = /^[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+){0,2}$/;
const MAX_TIMEZONE_LENGTH = 64;

/** Nome IANA canônico (forma de `Intl`) ou `null` se não for um fuso IANA válido. */
export function normalizeIanaTimeZone(raw: string): string | null {
  const value = raw.trim();
  if (value === '' || value !== raw || value.length > MAX_TIMEZONE_LENGTH) return null;
  if (!IANA_NAME.test(value) || !isValidTimeZone(value)) return null;
  const canonical = new Intl.DateTimeFormat('en-US', { timeZone: value }).resolvedOptions()
    .timeZone;
  return IANA_NAME.test(canonical) ? canonical : null;
}

function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const ms = Date.UTC(y ?? 0, (m ?? 1) - 1, (d ?? 1) + days);
  return new Date(ms).toISOString().slice(0, 10);
}

const LOCKED_BY_OLD_DAY: RuleError = {
  code: 'TIMEZONE_LOCKED_TODAY',
  message:
    'Você já registrou atividade hoje. Para proteger a ofensiva, troque o fuso horário amanhã, antes de jogar.',
};

const LOCKED_BY_NEW_DAY: RuleError = {
  code: 'TIMEZONE_LOCKED_TODAY',
  message:
    'Trocar para esse fuso agora mudaria o dia da sua ofensiva. Tente depois da primeira lição de amanhã.',
};

/**
 * RN05: troca o fuso IANA da ofensiva (evento `timezone_updated`, idempotente).
 *
 * Anti-abuso (trocar de fuso perto da meia-noite rendia um dia extra):
 * 1. Recusa (`TIMEZONE_LOCKED_TODAY`) se a última atividade é "hoje" no fuso antigo OU no novo.
 * 2. Nos demais casos REBASEIA `streakLastActivityDate` para o calendário novo preservando os dias
 *    decorridos (`hojeNovo - (hojeAntigo - última)`): a troca nunca ganha nem perde dias. Sem isso,
 *    voltar no calendário (ex.: +14 -> -10) "ressuscitaria" uma ofensiva já quebrada ou pouparia
 *    um Streak Freeze, e avançar puniria quem não fez nada de errado.
 */
export async function updateTimezone(
  deps: GamificationUseCaseDeps,
  input: IdempotentInput & { timezone: string }
): Promise<UseCaseResult<TimezoneUpdateOutcome>> {
  const timezone = normalizeIanaTimeZone(input.timezone);
  if (timezone === null) {
    return rejected(
      'INVALID_TIMEZONE',
      'Fuso horário inválido: use um nome IANA, ex.: America/Sao_Paulo.'
    );
  }
  const nowMs = deps.clock.nowMs();
  await ensureProfile(deps, input.userId, nowMs);
  const event = await deps.gamification.applyEconomicEvent<RuleError, TimezoneUpdateOutcome>(
    input.userId,
    {
      idempotencyKey: input.idempotencyKey,
      eventType: 'timezone_updated',
      payloadHash: input.payloadHash,
      mutate: (profile) => {
        if (profile.streakTimezone === timezone) {
          return { profile, result: { timezone } };
        }
        const last = profile.streakLastActivityDate;
        if (last === null) {
          return { profile: { ...profile, streakTimezone: timezone }, result: { timezone } };
        }
        const todayOld = toLocalDateKey(nowMs, profile.streakTimezone);
        const todayNew = toLocalDateKey(nowMs, timezone);
        if (last === todayOld) return { error: LOCKED_BY_OLD_DAY };
        if (last === todayNew) return { error: LOCKED_BY_NEW_DAY };
        const elapsedDays = diffLocalDays(last, todayOld);
        return {
          profile: {
            ...profile,
            streakTimezone: timezone,
            streakLastActivityDate: shiftDateKey(todayNew, -elapsedDays),
          },
          result: { timezone },
        };
      },
    }
  );
  if (event.status === 'conflict') return { status: 'conflict' };
  if (event.status === 'rejected') return rejected(event.error.code, event.error.message);
  if (event.result === undefined) return rejected('TIMEZONE_REJECTED', 'Fuso não alterado.');
  return { status: 'ok', replayed: event.status === 'duplicate', data: event.result };
}

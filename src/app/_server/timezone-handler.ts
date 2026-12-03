import { z } from 'zod';
import { normalizeIanaTimeZone, updateTimezone } from '@/core';
import {
  createMutationHandler,
  idempotencyKeyField,
  type ApiDeps,
  type ApiHandler,
} from './api-http';

/**
 * POST /api/gamification/timezone  { timezone }  (RN05). Arquivo separado de `api-handlers.ts`.
 * Mesmo contrato das demais mutações (`api-http`): 401 sem sessão, 403 origem, 429 rate limit,
 * 400 corpo/chave inválidos (fuso fora do padrão IANA já é 400 aqui), 409 reuso da chave,
 * 422 `TIMEZONE_LOCKED_TODAY` (anti-abuso da ofensiva, decidido no caso de uso).
 */
const timezoneBody = z.strictObject({
  timezone: z
    .string({ message: 'timezone deve ser um texto.' })
    .max(64, 'timezone deve ter no máximo 64 caracteres.')
    .refine((value) => normalizeIanaTimeZone(value) !== null, {
      message: 'timezone inválido: use um fuso IANA, ex.: America/Sao_Paulo.',
    }),
  idempotencyKey: idempotencyKeyField,
});

export function createTimezoneHandler(deps: ApiDeps): ApiHandler {
  return createMutationHandler(deps, {
    route: 'POST /api/gamification/timezone',
    schema: timezoneBody,
    run: ({ services, userId, body, idempotencyKey, payloadHash }) =>
      updateTimezone(services, { userId, idempotencyKey, payloadHash, timezone: body.timezone }),
  });
}

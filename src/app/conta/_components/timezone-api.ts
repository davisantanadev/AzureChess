import { newIdempotencyKey } from '@/app/_client/attempt-keys';
import type { TimezoneActionResult } from '@/features/account';

const UNAVAILABLE = 'Não foi possível salvar o fuso agora. Tente novamente.';

/**
 * `POST /api/gamification/timezone` (same-origin, cookie de sessão). Nunca lança: rede/servidor
 * viram `{ ok: false }` com mensagem pt-BR; 422 preserva o `code` (ex.: `TIMEZONE_LOCKED_TODAY`).
 */
export async function postTimezone(
  timezone: string,
  fetchImpl: typeof fetch = globalThis.fetch.bind(globalThis),
  idempotencyKey: string = newIdempotencyKey()
): Promise<TimezoneActionResult> {
  let response: Response;
  try {
    response = await fetchImpl('/api/gamification/timezone', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      credentials: 'same-origin',
      cache: 'no-store',
      body: JSON.stringify({ timezone }),
    });
  } catch {
    return { ok: false, message: 'Sem conexão. Verifique sua internet e tente de novo.' };
  }
  let json: unknown;
  try {
    json = await response.json();
  } catch {
    json = undefined;
  }
  if (response.ok) {
    const saved = (json as { timezone?: unknown } | undefined)?.timezone;
    return typeof saved === 'string'
      ? { ok: true, timezone: saved }
      : { ok: false, message: UNAVAILABLE };
  }
  const error = (json as { error?: { code?: unknown; message?: unknown } } | undefined)?.error;
  const code = typeof error?.code === 'string' ? error.code : undefined;
  if (response.status === 429) {
    return { ok: false, code, message: 'Muitas tentativas. Aguarde um minuto e tente de novo.' };
  }
  if (response.status === 401) {
    return { ok: false, code, message: 'Sua sessão expirou. Recarregue a página.' };
  }
  if (response.status === 422 && code) {
    return {
      ok: false,
      code,
      message: typeof error?.message === 'string' ? error.message : UNAVAILABLE,
    };
  }
  return { ok: false, code, message: UNAVAILABLE };
}

/**
 * Limitador de taxa de JANELA DESLIZANTE em memória.
 *
 * ATENÇÃO: o estado é POR PROCESSO. Em produção com várias instâncias/serverless o limite efetivo
 * é `limit x nº de instâncias`; para um limite global use um store compartilhado (ex.: Redis).
 * Serve como freio barato contra automação abusiva das mutações, não como controle distribuído.
 */
export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSec: number };

export interface RateLimiter {
  /** Registra uma tentativa de `key` em `nowMs` e diz se ela cabe na janela. */
  check(key: string, nowMs: number): RateLimitResult;
}

const SWEEP_THRESHOLD = 5_000;

export function createSlidingWindowLimiter(options: {
  limit: number;
  windowMs: number;
}): RateLimiter {
  const { limit, windowMs } = options;
  const hits = new Map<string, number[]>();

  function sweep(nowMs: number): void {
    for (const [key, stamps] of hits) {
      const last = stamps[stamps.length - 1];
      if (last === undefined || last <= nowMs - windowMs) hits.delete(key);
    }
  }

  return {
    check(key, nowMs) {
      if (hits.size > SWEEP_THRESHOLD) sweep(nowMs);
      const recent = (hits.get(key) ?? []).filter((stamp) => stamp > nowMs - windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        const oldest = recent[0] ?? nowMs;
        return {
          allowed: false,
          retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000)),
        };
      }
      recent.push(nowMs);
      hits.set(key, recent);
      return { allowed: true };
    },
  };
}

/** Padrão das mutações: 30 requisições por minuto por usuário. */
export const MUTATION_RATE_LIMIT = { limit: 30, windowMs: 60_000 } as const;

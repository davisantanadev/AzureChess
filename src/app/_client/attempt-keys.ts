/** Chave aleatória (header `Idempotency-Key`: 8-128 chars de [A-Za-z0-9_:-]). */
export function newIdempotencyKey(): string {
  const c = globalThis.crypto;
  if (typeof c?.randomUUID === 'function') return c.randomUUID();
  const bytes = c.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Chaves de idempotência por INTENÇÃO (escopo), não por requisição: a mesma chave é reutilizada
 * em todas as tentativas de uma intenção (ex.: reenvio após falha de rede, em que a 1a tentativa
 * pode ter chegado ao servidor) e só é trocada depois que a intenção terminou (`release`).
 */
export interface AttemptKeys {
  /** Chave da intenção `scope`: gera na 1a chamada e devolve a mesma até `release(scope)`. */
  createKeyForAttempt(scope: string): string;
  /** Encerra a intenção: a próxima chamada de `createKeyForAttempt(scope)` gera chave nova. */
  release(scope: string): void;
}

export function createAttemptKeys(generate: () => string = newIdempotencyKey): AttemptKeys {
  const keys = new Map<string, string>();
  return {
    createKeyForAttempt(scope) {
      let key = keys.get(scope);
      if (key === undefined) {
        key = generate();
        keys.set(scope, key);
      }
      return key;
    },
    release(scope) {
      keys.delete(scope);
    },
  };
}

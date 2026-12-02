import { createLocalTrailProgressAdapter } from '@/adapters/storage/local-trail-progress-adapter';
import type { TrailProgressPort } from '@/contracts';

let browserPort: TrailProgressPort | undefined;

/**
 * Porta de progresso única por aba: o fallback em memória do adapter sobrevive à
 * navegação client-side entre páginas. No servidor (SSR) devolve uma instância
 * descartável e nunca a guarda, evitando estado compartilhado entre requisições.
 */
export function getTrailProgressPort(): TrailProgressPort {
  if (typeof window === 'undefined') return createLocalTrailProgressAdapter({ storage: null });
  browserPort ??= createLocalTrailProgressAdapter();
  return browserPort;
}

/** Apenas para testes. */
export function resetTrailProgressPortForTests(): void {
  browserPort = undefined;
}

import type { ClockPort } from '@/contracts/clock-port';
import type {
  GamificationRepositoryPort,
  TrailProgressRepositoryPort,
} from '@/contracts/gamification-repository-port';
import type { LeagueRepositoryPort } from '@/contracts/league-repository-port';
import type { SectionDefinition } from '@/contracts/trail-schema';

/** Portas injetadas em todo caso de uso de gamificação (FF-02: tempo só via `clock`). */
export interface GamificationUseCaseDeps {
  gamification: GamificationRepositoryPort;
  trail: TrailProgressRepositoryPort;
  league: LeagueRepositoryPort;
  clock: ClockPort;
  catalog: readonly SectionDefinition[];
}

/**
 * Resultado uniforme dos casos de uso mutáveis:
 * - `ok`: aplicado agora ou reexecução idempotente (`replayed`); `data` é idêntico nos dois casos;
 * - `conflict`: mesma chave de idempotência com conteúdo diferente;
 * - `rejected`: regra de negócio recusou (nada gravado, chave não consumida).
 */
export type UseCaseResult<T> =
  | { status: 'ok'; replayed: boolean; data: T }
  | { status: 'conflict' }
  | { status: 'rejected'; code: string; message: string };

export function rejected(
  code: string,
  message: string
): { status: 'rejected'; code: string; message: string } {
  return { status: 'rejected', code, message };
}

/** Entrada comum das mutações econômicas idempotentes. */
export interface IdempotentInput {
  /** Usuário AUTENTICADO (sessão); nunca vem do corpo da requisição. */
  userId: string;
  idempotencyKey: string;
  /** Hash estável do corpo validado, calculado pelo servidor. */
  payloadHash: string;
}

import type { IsoWeekKeySchema, LeagueTier } from './gamification-schema';
import type { z } from 'zod';

/** Chave de semana ISO `YYYY-Www` (ex.: `2026-W49`). */
export type IsoWeekKey = z.infer<typeof IsoWeekKeySchema>;

export interface LeagueCohortRecord {
  cohortId: string;
  weekKey: IsoWeekKey;
  tier: LeagueTier;
}

export interface LeagueCohortEntry {
  userId: string;
  displayName: string;
  weeklyXp: number;
  /** Instante (ms) do último ganho de XP; desempata o ranking (quem chegou primeiro ganha). */
  updatedAtMs: number;
}

/**
 * Persistência das coortes semanais de liga. Contrato puro (só tipos).
 * Segurança: `userId` sempre é o autenticado no servidor, nunca vindo do cliente.
 */
export interface LeagueRepositoryPort {
  /**
   * Garante que `userId` pertence a uma coorte aberta de `(weekKey, tier)`.
   * - Se o usuário já é membro de uma coorte dessa `weekKey`, devolve ESSA coorte (idempotente).
   * - Senão, entra em uma coorte da mesma `weekKey`/`tier` com menos de `COHORT_MAX_SIZE`
   *   membros, ou cria uma nova. O teto de 30 NUNCA pode ser excedido, nem sob concorrência
   *   (Drizzle: trava/contagem na mesma transação; in-memory: seção crítica).
   *
   * `nowMs` (relógio injetado pelo chamador, nunca o do banco) vira `joined_at` e o
   * `updatedAtMs` inicial do membro novo, base do desempate do ranking. Membro já existente
   * não tem `updatedAtMs` alterado.
   */
  findOrCreateOpenCohort(
    weekKey: IsoWeekKey,
    tier: LeagueTier,
    userId: string,
    nowMs: number
  ): Promise<LeagueCohortRecord>;

  /**
   * Coorte da qual `userId` participa em `weekKey` (qualquer divisão), ou `null`. Somente leitura.
   * O handler usa a coorte da semana ANTERIOR para resolver a transição de tier
   * (promoção/rebaixamento) antes de alocar o usuário na semana atual.
   */
  findUserCohort(weekKey: IsoWeekKey, userId: string): Promise<LeagueCohortRecord | null>;

  /**
   * Soma `delta` (inteiro >= 0) ao XP semanal de `userId` na coorte e grava `updatedAtMs = nowMs`.
   * Rejeita a Promise se o usuário não for membro da coorte.
   *
   * `idempotencyKey` é OBRIGATÓRIA, com escopo `(userId, idempotencyKey)`: reaplicar a mesma chave
   * não soma de novo (resolve sem efeito). Como a soma roda em transação separada da econômica,
   * no caminho `'duplicate'` da conclusão de lição o handler DEVE chamar `addWeeklyXp` de novo com
   * a mesma chave, cobrindo queda entre as duas transações.
   *
   * O escopo `(userId, idempotencyKey)` é GLOBAL (não por semana/coorte): o handler do PR 3.3 deve
   * usar chave com a semana embutida (ex.: `${idempotencyKey}:league:${weekKey}`).
   *
   * Ordem de validação: 1) entrada (`delta` inteiro >= 0 e `idempotencyKey` não vazia; rejeita sem
   * consumir a chave), 2) idempotência (chave já aplicada resolve sem efeito), 3) associação
   * (rejeita se o usuário não for membro da coorte). Erros não incluem o `userId`.
   */
  addWeeklyXp(
    cohortId: string,
    userId: string,
    delta: number,
    nowMs: number,
    idempotencyKey: string
  ): Promise<void>;

  /** Membros da coorte (no máximo `COHORT_MAX_SIZE`), em ordem não garantida; o ranking é do core. */
  listCohortEntries(cohortId: string): Promise<LeagueCohortEntry[]>;
}

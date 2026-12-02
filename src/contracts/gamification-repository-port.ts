import type { GamificationProfile, ShopItemId } from './gamification-schema';
import type { TrailProgressSnapshot } from './trail-schema';

/**
 * Portas assíncronas de persistência de gamificação e trilha por usuário.
 * Contrato puro (só tipos): implementado por `adapters/db-drizzle-postgres` e `adapters/db-memory`.
 *
 * Segurança: todas as operações recebem o `userId` AUTENTICADO resolvido no servidor;
 * nenhuma rota pode repassar um `userId` vindo do cliente (anti-IDOR).
 */

/** Valores iniciais de um perfil novo. Calculados pelo chamador (relógio via `ClockPort`). */
export type GamificationProfileDefaults = GamificationProfile;

/** Estado econômico completo do usuário, lido e gravado de forma atômica. */
export interface EconomicState {
  profile: GamificationProfile;
  /** Itens de compra única possuídos (temas). Consumíveis não aparecem aqui. */
  ownedItemIds: ShopItemId[];
  trail: TrailProgressSnapshot;
}

/**
 * Resultado de sucesso da função `mutate` de um evento econômico.
 *
 * NÃO traz `xpDelta`/`gemsDelta`: o adapter DERIVA os deltas do ledger pela diferença entre o
 * perfil antes e depois (`profile.xpTotal`/`profile.gems`), e VALIDA o perfil novo com
 * `GamificationProfileSchema` antes de gravar (perfil inválido rejeita a Promise e nada é gravado).
 */
export interface EconomicMutationSuccess<TResult = unknown> {
  /** Perfil completo a persistir (já com XP/gemas/corações/ofensiva/liga atualizados). */
  profile: GamificationProfile;
  /**
   * Inventário COMPLETO de itens de compra única após o evento (o que `purchaseShopItem`
   * devolve em `ownedItemIds`); o adapter grava a diferença. Omitir = não alterar.
   */
  ownedItemIds?: ShopItemId[];
  /**
   * Trilha a persistir na MESMA transação (ex.: lição concluída). Omitir = não alterar.
   * Informada, é SEMPRE MESCLADA ao estado atual (nunca substitui): união de `completedLessonIds`
   * e `skippedUnitIds` (nunca remove), `lessonBestAccuracy` = máximo por lição e
   * `lastPlayedLessonId` = o que chega, se presente, senão o atual.
   */
  trail?: TrailProgressSnapshot;
  /**
   * Resultado de domínio JSON-serializável (ex.: recompensa da lição). O adapter o grava no
   * ledger e o devolve em `'applied'` e, idêntico ao original, em `'duplicate'`.
   */
  result?: TResult;
}

/** Falha de regra de negócio: nada é persistido e a chave de idempotência NÃO é consumida. */
export interface EconomicMutationFailure<TError = unknown> {
  error: TError;
}

export type EconomicMutation<TError = unknown, TResult = unknown> =
  EconomicMutationSuccess<TResult> | EconomicMutationFailure<TError>;

export interface EconomicEventInput<TError = unknown, TResult = unknown> {
  /**
   * Chave de idempotência fornecida pelo cliente/servidor. ESCOPO: `(userId, idempotencyKey)` —
   * a mesma chave de usuários diferentes não colide (PR 3.2: PK composta no ledger).
   * Registrada no ledger na mesma transação que as mudanças de estado.
   */
  idempotencyKey: string;
  /** Rótulo do ledger (ex.: `lesson_completed`, `shop_purchase`, `guest_migration`). */
  eventType: string;
  /**
   * Hash estável do payload JÁ VALIDADO do evento (calculado pelo handler, ex.: SHA-256 do JSON
   * canônico com chaves ordenadas). Serve para detectar reuso da chave com conteúdo diferente.
   */
  payloadHash: string;
  /**
   * Função PURA e síncrona (sem I/O nem relógio próprio) que recebe o estado travado/atual
   * e devolve o novo estado ou `{ error }`. Pode ser chamada no máximo uma vez por tentativa.
   */
  mutate: (
    profile: GamificationProfile,
    ownedItemIds: readonly ShopItemId[],
    trail: TrailProgressSnapshot
  ) => EconomicMutation<TError, TResult>;
}

export type EconomicEventResult<TError = unknown, TResult = unknown> =
  | {
      /** Evento aplicado agora: estado persistido e ledger gravado. */
      status: 'applied';
      state: EconomicState;
      /** Deltas derivados pelo adapter (perfil depois - antes). */
      xpDelta: number;
      gemsDelta: number;
      result?: TResult;
    }
  | {
      /**
       * `(userId, idempotencyKey)` já existia com MESMO `eventType` e `payloadHash`: NADA foi
       * reaplicado (`mutate` não é chamada). `state` é o estado ATUAL; `result`, `xpDelta` e
       * `gemsDelta` são os do evento original, lidos do ledger.
       */
      status: 'duplicate';
      state: EconomicState;
      xpDelta: number;
      gemsDelta: number;
      result?: TResult;
    }
  | {
      /**
       * A chave já existia, mas com `eventType` ou `payloadHash` DIFERENTES (reuso indevido):
       * nada é aplicado e nada muda. O handler deve responder 409.
       */
      status: 'conflict';
      state: EconomicState;
    }
  | {
      /** `mutate` devolveu `{ error }`: nada persistido, chave NÃO consumida (pode ser reenviada). */
      status: 'rejected';
      state: EconomicState;
      error: TError;
    };

export interface GamificationRepositoryPort {
  /** Perfil do usuário ou `null` se ainda não existe. Somente leitura. */
  getProfile(userId: string): Promise<GamificationProfile | null>;

  /**
   * Cria o perfil com `defaults` se ausente e devolve o perfil resultante.
   * Idempotente e seguro sob concorrência (ex.: `INSERT ... ON CONFLICT DO NOTHING`):
   * se já existe, devolve o existente sem sobrescrevê-lo.
   */
  createProfileIfMissing(
    userId: string,
    defaults: GamificationProfileDefaults
  ): Promise<GamificationProfile>;

  /**
   * Itens de compra única possuídos (temas), ORDENADOS por id (ordem determinística, igual em
   * todos os adapters). Somente leitura.
   */
  listOwnedItems(userId: string): Promise<ShopItemId[]>;

  /**
   * Operação transacional genérica para TODA mutação econômica (lição, compra, equipar,
   * coração consumido, migração de convidado).
   *
   * Semântica obrigatória das implementações:
   * 1. Atômica: perfil + inventário + trilha + ledger gravam juntos ou nada grava.
   * 2. Serializada por usuário: lê o estado com trava de linha (Drizzle: `db.transaction` +
   *    `SELECT ... FOR UPDATE` no perfil; in-memory: seção crítica por `userId`).
   * 3. Idempotente por `(userId, idempotencyKey)` (nunca só pela chave). Protocolo:
   *    - chave inédita: chama `mutate`; sucesso => `'applied'` (grava estado + ledger com
   *      `eventType`, `payloadHash`, `result` e deltas derivados); `{ error }` => `'rejected'`.
   *    - chave existente com mesmo `eventType` e `payloadHash` => `'duplicate'`: não chama
   *      `mutate`, não altera nada, devolve o `result` original e o estado atual.
   *    - chave existente com `eventType` ou `payloadHash` diferentes => `'conflict'`: não chama
   *      `mutate` e não altera nada.
   *    - `'rejected'` não consome a chave: o mesmo pedido pode ser reenviado depois.
   *    Duas requisições concorrentes com a mesma chave resultam em exatamente um `'applied'`.
   * 4. Antes de gravar, valida o perfil novo com `GamificationProfileSchema` e deriva
   *    `xpDelta`/`gemsDelta` por diferença (perfil depois - antes); perfil inválido rejeita a Promise.
   * 5. `idempotencyKey` vazia e `ownedItemIds` com id fora de `ShopItemIdSchema` rejeitam a Promise
   *    (nada gravado, chave não consumida); mensagens de erro não incluem o `userId`.
   *    `state.ownedItemIds` e as listas da trilha em `state.trail` saem ORDENADOS por id.
   * 6. Se o perfil não existir, é tratado como erro de programação (rejeita a Promise);
   *    chame `createProfileIfMissing` antes.
   *
   * Liga: o XP semanal (`LeagueRepositoryPort.addWeeklyXp`) é uma segunda transação. No caminho
   * `'duplicate'` da conclusão de lição o handler DEVE reexecutar `addWeeklyXp` com a mesma
   * chave (idempotente), cobrindo uma queda entre as duas transações. Como o escopo da
   * idempotência é `(userId, chave)` GLOBAL, a chave do XP semanal deve embutir a semana
   * (ex.: `${idempotencyKey}:league:${weekKey}`) para não colidir entre semanas.
   */
  applyEconomicEvent<TError = unknown, TResult = unknown>(
    userId: string,
    event: EconomicEventInput<TError, TResult>
  ): Promise<EconomicEventResult<TError, TResult>>;
}

/** Progresso da trilha por usuário (`user_trail_progress` + `user_skipped_units`). */
export interface TrailProgressRepositoryPort {
  /**
   * Snapshot atual (vazio, `version: 1`, se o usuário nunca jogou). Somente leitura.
   * `completedLessonIds` e `skippedUnitIds` saem ORDENADOS por id (ordem determinística).
   */
  getSnapshot(userId: string): Promise<TrailProgressSnapshot>;

  /**
   * Mescla um snapshot (ex.: do `localStorage` do convidado) ao progresso do usuário:
   * união de `completedLessonIds` e `skippedUnitIds` (nunca remove), `Math.max` por lição em
   * `lessonBestAccuracy` e `lastPlayedLessonId` = o do snapshot recebido se presente, senão o
   * atual (mesma regra de mescla da trilha em `applyEconomicEvent`). Idempotente: reaplicar o
   * mesmo snapshot não muda nada.
   * Devolve o snapshot resultante.
   */
  mergeSnapshot(userId: string, snapshot: TrailProgressSnapshot): Promise<TrailProgressSnapshot>;
}

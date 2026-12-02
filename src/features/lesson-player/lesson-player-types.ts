import type {
  AlternativeMoveValidatorPort,
  LessonCompletionReward,
  LessonPlayerData,
  TrailProgressPort,
} from '@/contracts';
import type { AudioSfxPort } from '@/core';

export type { LessonPlayerData, LessonPlayerTutor } from '@/contracts';

/** Estado de corações devolvido pelo servidor após um erro ou uma recarga. */
export type LessonHeartsState = {
  hearts: number;
  maxHearts: number;
  nextRefillInMs: number | null;
  isPremium: boolean;
};

/** Resultado de uma chamada de gamificação: sucesso, recusa de regra (422) ou falha de rede/servidor. */
export type LessonGamificationResult<T> =
  | { ok: true; data: T }
  | { ok: false; kind: 'rule'; code: string; message: string }
  | { ok: false; kind: 'unavailable'; message: string };

/**
 * Porta de gamificação da tela de lição (opcional). Sem ela o player funciona offline como na
 * Fase 2. O Composition Root em `src/app/` implementa sobre as APIs `/api/*`; a feature nunca
 * importa adapters nem faz `fetch` direto (`FF-01`).
 */
export type LessonGamificationPort = {
  /** Estado inicial de corações (para bloquear a lição já sem corações). */
  getHearts(): Promise<LessonGamificationResult<LessonHeartsState>>;
  /** Erro em modo `'lesson'` consome 1 coração (RN03). Código de regra `NO_HEARTS` quando zerado. */
  recordMistake(input: {
    idempotencyKey: string;
  }): Promise<LessonGamificationResult<LessonHeartsState>>;
  /** Conclusão da lição ou do nivelamento: XP, gemas, ofensiva e liga calculados no servidor. */
  completeLesson(input: {
    idempotencyKey: string;
    lessonId: string;
    mode: 'lesson' | 'placement';
    accuracyPercent: number;
    sectionId?: string;
  }): Promise<LessonGamificationResult<LessonCompletionReward>>;
  /** Recarga de corações com gemas (item `heart_refill` da loja). */
  refillHeartsWithGems(input: {
    idempotencyKey: string;
  }): Promise<LessonGamificationResult<LessonHeartsState>>;
  /** Href de uma lição já concluída para praticar e ganhar +1 coração (RN04), ou `null`. */
  practiceHref?: string | null;
};

/** Portas concretas injetadas pelo Composition Root client-side em `src/app/`. */
export type LessonPlayerPorts = {
  audioPort?: AudioSfxPort;
  progressPort: TrailProgressPort;
  moveValidator?: AlternativeMoveValidatorPort;
  gamification?: LessonGamificationPort;
  /**
   * Lição já concluída aberta como PRÁTICA (RN04): abre mesmo com 0 corações e erros não
   * consomem coração; concluir rende o coração de prática concedido pelo servidor.
   */
  practiceMode?: boolean;
  /** Gera chaves de idempotência (injetado para testes determinísticos). */
  createIdempotencyKey?: () => string;
};

export type LessonPlayerProps = LessonPlayerData & LessonPlayerPorts;

'use client';

import * as React from 'react';
import Link from 'next/link';
import { Trophy } from 'lucide-react';
import type { LessonCompletionReward } from '@/contracts';
import type { LessonSessionMode, LessonSummary } from '@/core';
import { cn } from '@/shared/lib/cn';

/** Estado dos ganhos reais calculados no servidor (ausente = sem porta de gamificação). */
export type LessonRewardState =
  | { status: 'loading' }
  | { status: 'ready'; reward: LessonCompletionReward }
  | { status: 'unavailable' }
  | { status: 'rule'; code: string };

const ZONE_TEXT = {
  promotion: 'Zona de promoção',
  safe: 'Zona segura',
  demotion: 'Zona de rebaixamento',
} as const;

function dayLabel(count: number): string {
  return `${count} ${count === 1 ? 'dia' : 'dias'}`;
}

function streakText(streak: LessonCompletionReward['streak']): string {
  if (streak.broken) return 'Ofensiva reiniciada: uma nova sequência começa hoje.';
  if (streak.freezeConsumed) {
    return `Ofensiva protegida por Streak Freeze: ${dayLabel(streak.count)}.`;
  }
  if (streak.extended) return `Ofensiva estendida: ${dayLabel(streak.count)}!`;
  return `Ofensiva mantida: ${dayLabel(streak.count)}.`;
}

function ruleText(code: string): string {
  return code === 'LESSON_LOCKED'
    ? 'Lição bloqueada: os ganhos não foram contabilizados. Seu progresso neste aparelho foi salvo.'
    : 'Não foi possível contabilizar os ganhos desta lição. Seu progresso neste aparelho foi salvo.';
}

function RewardsBody({
  state,
  onRetry,
}: {
  state: LessonRewardState;
  onRetry: (() => void) | undefined;
}): React.JSX.Element {
  if (state.status === 'loading') {
    return <p className="text-sm font-semibold text-ac-text-muted">Calculando seus ganhos…</p>;
  }
  if (state.status === 'unavailable') {
    return (
      <>
        <p className="text-sm font-semibold text-ac-text-muted">
          Não foi possível registrar seus ganhos agora.
        </p>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="btn-juicy btn-juicy--outline min-h-[44px] rounded-2xl px-5 text-base"
          >
            Tentar de novo
          </button>
        ) : null}
      </>
    );
  }
  if (state.status === 'rule') {
    return <p className="text-sm font-semibold text-ac-text-muted">{ruleText(state.code)}</p>;
  }
  const { reward } = state;
  return (
    <>
      <ul className="flex flex-wrap items-center justify-center gap-2">
        <li className="rounded-full border-2 border-ac-border bg-ac-surface px-3 py-1 text-sm font-extrabold text-ac-text">
          +{reward.xpAwarded} XP
        </li>
        <li className="rounded-full border-2 border-ac-border bg-ac-surface px-3 py-1 text-sm font-extrabold text-ac-text">
          +{reward.gemsAwarded} {reward.gemsAwarded === 1 ? 'gema' : 'gemas'}
        </li>
        {reward.heartsAwarded > 0 ? (
          <li className="rounded-full border-2 border-ac-border bg-ac-surface px-3 py-1 text-sm font-extrabold text-ac-text">
            +{reward.heartsAwarded} coração
          </li>
        ) : null}
      </ul>
      <p className="text-sm font-semibold text-ac-text">{streakText(reward.streak)}</p>
      {reward.league ? (
        <p className="text-sm font-semibold text-ac-text">
          Liga: {reward.league.rank}º lugar · {ZONE_TEXT[reward.league.zone]}
        </p>
      ) : null}
    </>
  );
}

/** Um único contêiner `role="status"` persistente: só os filhos mudam (leitor de tela anuncia). */
function Rewards({
  state,
  onRetry,
}: {
  state: LessonRewardState;
  onRetry: (() => void) | undefined;
}): React.JSX.Element {
  return (
    <div role="status" aria-label="Seus ganhos" className="flex flex-col items-center gap-2">
      <RewardsBody state={state} onRetry={onRetry} />
    </div>
  );
}

export interface LessonCompleteScreenProps {
  mode: LessonSessionMode;
  summary: LessonSummary;
  minAccuracyPercent: number;
  exitHref: string;
  persistError: boolean;
  rewards?: LessonRewardState;
  /** Repete a conclusão com a mesma chave de idempotência (só em `unavailable`). */
  onRetryRewards?: () => void;
}

/** Tela de celebração: precisão, acertos de primeira e, no nivelamento, o veredito (RN08). */
export function LessonCompleteScreen({
  mode,
  summary,
  minAccuracyPercent,
  exitHref,
  persistError,
  rewards,
  onRetryRewards,
}: LessonCompleteScreenProps): React.JSX.Element {
  const isPlacement = mode === 'placement';
  const failedPlacement = isPlacement && !summary.passed;
  const headingRef = React.useRef<HTMLHeadingElement | null>(null);

  // Ao concluir, o foco vai ao título; o resultado é lido via aria-describedby.
  React.useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <main
      data-testid="lesson-complete"
      className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col items-center justify-center gap-3 overflow-y-auto px-4 py-4 text-center"
    >
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex h-20 w-20 items-center justify-center rounded-full border-b-4 text-white',
          failedPlacement ? 'border-ac-border bg-ac-text-muted' : 'border-ac-gold-lip bg-ac-gold'
        )}
      >
        <Trophy className="h-10 w-10" />
      </span>

      <h1
        ref={headingRef}
        tabIndex={-1}
        aria-describedby="lesson-complete-result"
        className="font-display text-2xl font-bold text-ac-text outline-none"
      >
        {isPlacement
          ? summary.passed
            ? 'Aprovado!'
            : 'Ainda não foi desta vez'
          : 'Lição concluída!'}
      </h1>

      <div id="lesson-complete-result" className="flex flex-col items-center gap-3">
        <p className="font-display text-5xl font-bold text-ac-text">{summary.accuracyPercent}%</p>
        <p className="text-sm font-semibold text-ac-text-muted">Precisão</p>

        <p className="text-base font-semibold text-ac-text">
          Acertos de primeira: {summary.firstTryCorrect} de {summary.totalExercises}
        </p>
      </div>

      {isPlacement ? (
        <p className="text-sm font-semibold text-ac-text-muted">
          Mínimo exigido: {minAccuracyPercent}%
        </p>
      ) : null}

      {rewards ? <Rewards state={rewards} onRetry={onRetryRewards} /> : null}

      {persistError ? (
        <p role="alert" className="text-sm font-bold text-ac-danger-text">
          Não foi possível salvar seu progresso neste aparelho.
        </p>
      ) : null}

      <Link
        href={exitHref}
        className="btn-juicy btn-juicy--primary mt-2 min-h-[52px] rounded-2xl px-7 text-lg"
      >
        Voltar para a Trilha
      </Link>
    </main>
  );
}

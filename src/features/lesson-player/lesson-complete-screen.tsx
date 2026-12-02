'use client';

import * as React from 'react';
import Link from 'next/link';
import { Trophy } from 'lucide-react';
import type { LessonSessionMode, LessonSummary } from '@/core';
import { cn } from '@/shared/lib/cn';

export interface LessonCompleteScreenProps {
  mode: LessonSessionMode;
  summary: LessonSummary;
  minAccuracyPercent: number;
  exitHref: string;
  persistError: boolean;
}

/** Tela de celebração: precisão, acertos de primeira e, no nivelamento, o veredito (RN08). */
export function LessonCompleteScreen({
  mode,
  summary,
  minAccuracyPercent,
  exitHref,
  persistError,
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

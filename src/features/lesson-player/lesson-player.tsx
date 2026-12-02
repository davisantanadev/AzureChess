'use client';

import * as React from 'react';
import Link from 'next/link';
import { Check, TriangleAlert, X } from 'lucide-react';
import type { LessonCompletionReward } from '@/contracts';
import type { ApplyMoveSuccess } from '@/core';
import {
  applyPlacementTestResult,
  completeLesson,
  continueLesson,
  createLessonSession,
  evaluateMoveAnswer,
  getCurrentCard,
  getLessonProgress,
  getLessonSummary,
  requestHint,
  submitChoice,
  submitMove,
} from '@/core';
import { InteractiveChessboard } from '@/shared/board/interactive-chessboard';
import { JuicyButton } from '@/shared/design-system/juicy-button';
import { cn } from '@/shared/lib/cn';
import { LessonCompleteScreen, type LessonRewardState } from './lesson-complete-screen';
import type {
  LessonGamificationResult,
  LessonHeartsState,
  LessonPlayerProps,
} from './lesson-player-types';

/** `hud` não está em `LessonPlayerProps` (contrato fixo): a prop é aceita aqui, no componente. */
export type LessonPlayerComponentProps = LessonPlayerProps & { hud?: React.ReactNode };

/** Janela em que o Continuar é ignorado após abrir o feedback (evita avanço acidental). */
const CONTINUE_GUARD_MS = 300;

type AnswerPosition = {
  fen: string;
  lastMove: { from: ApplyMoveSuccess['from']; to: ApplyMoveSuccess['to'] };
};

/** UUID v4; sem `randomUUID` (contexto inseguro, ex.: http://IP da LAN) usa `getRandomValues`. */
function defaultIdempotencyKey(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0'));
  return `${h.slice(0, 4).join('')}-${h.slice(4, 6).join('')}-${h.slice(6, 8).join('')}-${h
    .slice(8, 10)
    .join('')}-${h.slice(10).join('')}`;
}

const INTERACTIVE_TARGET = 'button, a, input, select, textarea, dialog, [role="button"]';

function ExitDialog({
  dialogRef,
  exitHref,
}: {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  exitHref: string;
}): React.JSX.Element {
  const close = (): void => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="lesson-exit-title"
      className="m-auto w-[min(92vw,24rem)] rounded-2xl border-2 border-ac-border bg-ac-surface-elevated p-5 text-ac-text shadow-xl backdrop:bg-slate-950/55"
    >
      <h2 id="lesson-exit-title" className="font-display text-xl font-bold">
        Sair agora? Seu progresso nesta lição será perdido.
      </h2>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row-reverse">
        <JuicyButton variant="primary" autoFocus className="flex-1" onClick={close}>
          Continuar lição
        </JuicyButton>
        <Link
          href={exitHref}
          className="btn-juicy btn-juicy--outline min-h-[44px] flex-1 rounded-2xl px-5 text-base"
        >
          Sair
        </Link>
      </div>
    </dialog>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled])';

function refillErrorText(result: Exclude<LessonGamificationResult<unknown>, { ok: true }>): string {
  if (result.kind === 'unavailable') return 'Sem conexão. Tente recarregar novamente em instantes.';
  if (result.code === 'INSUFFICIENT_GEMS') {
    return 'Você não tem gemas suficientes para recarregar os corações.';
  }
  return 'Não foi possível recarregar os corações agora.';
}

/**
 * Modal de corações esgotados. Escape NÃO fecha: com 0 corações a lição não continua, então as
 * únicas saídas são recarregar (gemas), praticar ou voltar à Trilha. Foco inicial na recarga,
 * Tab preso no diálogo e foco devolvido ao elemento anterior ao desmontar.
 */
function OutOfHeartsDialog({
  exitHref,
  practiceHref,
  refilling,
  error,
  onRefill,
}: {
  exitHref: string;
  practiceHref: string | null | undefined;
  refilling: boolean;
  error: string | null;
  onRefill: () => void;
}): React.JSX.Element {
  const dialogRef = React.useRef<HTMLDialogElement | null>(null);
  const refillRef = React.useRef<HTMLButtonElement | null>(null);

  // Esc duplo pode fechar o <dialog> (CloseWatcher): enquanto bloqueado, reabre.
  const reopen = (): void => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  };

  React.useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (dialog) {
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else dialog.setAttribute('open', '');
    }
    refillRef.current?.focus();
    return () => {
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>): void => {
    if (event.key === 'Escape') {
      event.preventDefault();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="lesson-hearts-title"
      onCancel={(event) => event.preventDefault()}
      onClose={reopen}
      onKeyDown={onKeyDown}
      className="m-auto w-[min(92vw,24rem)] rounded-2xl border-2 border-ac-border bg-ac-surface-elevated p-5 text-ac-text shadow-xl backdrop:bg-slate-950/55"
    >
      <h2 id="lesson-hearts-title" className="font-display text-xl font-bold">
        Seus corações acabaram!
      </h2>
      <p className="mt-1 text-sm font-semibold text-ac-text-muted">
        Recarregue para continuar esta lição.
      </p>
      {error ? (
        <p role="alert" className="mt-2 text-sm font-bold text-ac-danger-text">
          {error}
        </p>
      ) : null}
      <div className="mt-4 flex flex-col gap-2">
        <JuicyButton
          ref={refillRef}
          variant="primary"
          disabled={refilling}
          aria-busy={refilling}
          onClick={onRefill}
        >
          Recarregar com Gemas
        </JuicyButton>
        {practiceHref ? (
          <Link
            href={practiceHref}
            className="btn-juicy btn-juicy--gold min-h-[44px] rounded-2xl px-5 text-base"
          >
            Praticar para ganhar +1 coração
          </Link>
        ) : null}
        <Link
          href={exitHref}
          className="btn-juicy btn-juicy--outline min-h-[44px] rounded-2xl px-5 text-base"
        >
          Voltar para a Trilha
        </Link>
      </div>
    </dialog>
  );
}

function ChoiceList({
  choices,
  selected,
  disabled,
  onSelect,
}: {
  choices: readonly string[];
  selected: number | null;
  disabled: boolean;
  onSelect: (index: number) => void;
}): React.JSX.Element {
  return (
    <div
      role="group"
      aria-label="Alternativas"
      className="mx-auto grid w-full max-w-md shrink-0 grid-cols-1 gap-y-1 px-4"
    >
      {choices.map((text, index) => (
        <JuicyButton
          key={index}
          variant="option"
          size="md"
          selected={selected === index}
          disabled={disabled}
          className="justify-start text-left"
          onClick={() => onSelect(index)}
        >
          {text}
        </JuicyButton>
      ))}
    </div>
  );
}

/**
 * Player de lição / teste de nivelamento. Estado da sessão vem do domínio puro
 * (`@/core`); aqui só há apresentação, foco, som e persistência ao concluir.
 */
export function LessonPlayer({
  mode,
  activityId,
  sectionId,
  title,
  tutor,
  exercises,
  minAccuracyPercent,
  sections,
  exitHref,
  audioPort,
  progressPort,
  moveValidator,
  gamification,
  createIdempotencyKey,
  hud,
  practiceMode = false,
}: LessonPlayerComponentProps): React.JSX.Element {
  const [session, setSession] = React.useState(() =>
    createLessonSession(exercises, {
      mode,
      ...(minAccuracyPercent !== undefined ? { minAccuracyPercent } : {}),
    })
  );
  const [selectedChoice, setSelectedChoice] = React.useState<number | null>(null);
  const [persistError, setPersistError] = React.useState(false);
  const [answerPosition, setAnswerPosition] = React.useState<AnswerPosition | null>(null);
  const [pending, setPending] = React.useState(false);
  const [advanceSeq, setAdvanceSeq] = React.useState(0);
  const [heartsBlocked, setHeartsBlocked] = React.useState(false);
  const [refilling, setRefilling] = React.useState(false);
  const [refillError, setRefillError] = React.useState<string | null>(null);
  const [rewards, setRewards] = React.useState<LessonRewardState | undefined>(undefined);

  const dialogRef = React.useRef<HTMLDialogElement | null>(null);
  const continueRef = React.useRef<HTMLButtonElement | null>(null);
  const attemptRef = React.useRef(0);
  const playedSeqRef = React.useRef(0);
  const persistedRef = React.useRef(false);
  const tutorRef = React.useRef<HTMLDivElement | null>(null);
  const continueArmedRef = React.useRef(true);
  const reportedMistakesRef = React.useRef(0);
  const heartsLoadedRef = React.useRef(false);
  const sessionKeyRef = React.useRef<string | null>(null);
  const heartsSeqRef = React.useRef(0);
  const heartsAppliedSeqRef = React.useRef(0);
  const accuracyRef = React.useRef(0);
  const keyFactoryRef = React.useRef<() => string>(defaultIdempotencyKey);
  React.useEffect(() => {
    keyFactoryRef.current = createIdempotencyKey ?? defaultIdempotencyKey;
  }, [createIdempotencyKey]);

  const card = getCurrentCard(session);
  const progress = getLessonProgress(session);
  const summary = getLessonSummary(session);
  const answered = card !== null && card.status !== 'awaiting';
  const isChoice = card?.exercise.type === 'MULTIPLE_CHOICE';

  // Corações: só em modo `lesson`, fora da prática e com porta. `unavailable` nunca bloqueia
  // (offline gracioso). Cada requisição leva um número de sequência: respostas mais antigas que
  // a última já aplicada são ignoradas (uma resposta atrasada não desbloqueia o que um resultado
  // mais novo bloqueou). Só a recarga com gemas (sucesso) desbloqueia explicitamente.
  const trackHearts = React.useCallback(
    (request: Promise<LessonGamificationResult<LessonHeartsState>>): void => {
      const seq = ++heartsSeqRef.current;
      request.then(
        (result) => {
          if (seq < heartsAppliedSeqRef.current) return;
          if (result.ok) {
            heartsAppliedSeqRef.current = seq;
            setHeartsBlocked(!result.data.isPremium && result.data.hearts <= 0);
          } else if (result.kind === 'rule' && result.code === 'NO_HEARTS') {
            heartsAppliedSeqRef.current = seq;
            setHeartsBlocked(true);
          }
        },
        () => undefined
      );
    },
    []
  );

  const heartsActive = gamification !== undefined && mode === 'lesson' && !practiceMode;

  // Estado inicial: sem corações, o modal aparece antes do primeiro card.
  React.useEffect(() => {
    if (!gamification || !heartsActive || heartsLoadedRef.current) return;
    heartsLoadedRef.current = true;
    trackHearts(gamification.getHearts());
  }, [gamification, heartsActive, trackHearts]);

  // Um recordMistake por erro: o contador de erros da sessão só cresce e a ref evita repetir
  // em re-render/StrictMode; a chave é gerada uma vez por erro. Em prática, nenhum erro é reportado.
  React.useEffect(() => {
    if (!gamification || !heartsActive) return;
    while (reportedMistakesRef.current < session.mistakesCount) {
      reportedMistakesRef.current += 1;
      const idempotencyKey = keyFactoryRef.current();
      trackHearts(gamification.recordMistake({ idempotencyKey }));
    }
  }, [gamification, heartsActive, session.mistakesCount, trackHearts]);

  const handleRefill = (): void => {
    if (!gamification || refilling) return;
    setRefilling(true);
    setRefillError(null);
    const seq = ++heartsSeqRef.current;
    gamification.refillHeartsWithGems({ idempotencyKey: keyFactoryRef.current() }).then(
      (result) => {
        setRefilling(false);
        if (result.ok) {
          if (result.data.isPremium || result.data.hearts > 0) {
            heartsAppliedSeqRef.current = Math.max(heartsAppliedSeqRef.current, seq);
            setHeartsBlocked(false);
          } else setRefillError('Não foi possível recarregar os corações agora.');
        } else setRefillError(refillErrorText(result));
      },
      () => {
        setRefilling(false);
        setRefillError('Sem conexão. Tente recarregar novamente em instantes.');
      }
    );
  };

  const reportCompletion = (accuracyPercent: number): void => {
    if (!gamification) return;
    accuracyRef.current = accuracyPercent;
    sessionKeyRef.current ??= keyFactoryRef.current();
    setRewards({ status: 'loading' });
    const settle = (result: LessonGamificationResult<LessonCompletionReward>): void => {
      if (result.ok) setRewards({ status: 'ready', reward: result.data });
      else if (result.kind === 'rule') setRewards({ status: 'rule', code: result.code });
      else setRewards({ status: 'unavailable' });
    };
    gamification
      .completeLesson({
        idempotencyKey: sessionKeyRef.current,
        lessonId: activityId,
        mode,
        accuracyPercent,
        ...(mode === 'placement' ? { sectionId } : {}),
      })
      .then(settle, () => setRewards({ status: 'unavailable' }));
  };

  // Retry da conclusão: mesma idempotencyKey (idempotente no servidor).
  const retryRewards = (): void => reportCompletion(accuracyRef.current);

  // Som do feedback: uma vez por resposta avaliada (feedbackSeq).
  React.useEffect(() => {
    if (session.feedbackSeq === playedSeqRef.current) return;
    playedSeqRef.current = session.feedbackSeq;
    if (session.lastFeedbackSound === 'correct') audioPort?.play('lesson-correct');
    else if (session.lastFeedbackSound === 'wrong') audioPort?.play('lesson-wrong');
  }, [audioPort, session.feedbackSeq, session.lastFeedbackSound]);

  // Ao abrir o sheet de feedback, o foco vai para "Continuar" (Enter nativo avança).
  React.useEffect(() => {
    if (answered) continueRef.current?.focus();
  }, [answered, session.feedbackSeq]);

  // Guarda de 300ms: Enter/Espaço mantidos ou repetidos não pulam o feedback recém-aberto.
  React.useEffect(() => {
    if (!answered) return;
    continueArmedRef.current = false;
    const timer = setTimeout(() => {
      continueArmedRef.current = true;
    }, CONTINUE_GUARD_MS);
    return () => clearTimeout(timer);
  }, [answered, session.feedbackSeq]);

  // Ao trocar de card, o foco vai ao balão do tutor (leitor de tela lê o prompt novo).
  React.useEffect(() => {
    if (advanceSeq === 0) return;
    tutorRef.current?.focus();
  }, [advanceSeq]);

  // Conclusão: som + persistência única, disparadas no handler (cliente) quando o "Continuar"
  // esvazia a fila. `load()` nunca roda no render/SSR. Nivelamento: só salva quando aprovado
  // (`applyPlacementTestResult` com passed=false devolve o snapshot intacto, salvar seria redundante).
  const handleContinue = (viaKeyboard: boolean): void => {
    if (viaKeyboard && !continueArmedRef.current) return;
    attemptRef.current += 1;
    setSelectedChoice(null);
    setAnswerPosition(null);
    setPending(false);
    setAdvanceSeq((n) => n + 1);
    const next = continueLesson(session);
    setSession(next);
    if (getCurrentCard(next) !== null || persistedRef.current) return;
    persistedRef.current = true;
    audioPort?.play('lesson-complete');
    const result = getLessonSummary(next);
    try {
      if (mode === 'lesson') {
        progressPort.save(completeLesson(progressPort.load(), activityId, result.accuracyPercent));
      } else if (result.passed) {
        progressPort.save(applyPlacementTestResult(progressPort.load(), sections, sectionId, true));
      }
    } catch {
      setPersistError(true);
    }
    reportCompletion(result.accuracyPercent);
  };

  const handleContinueRef = React.useRef(handleContinue);
  React.useEffect(() => {
    handleContinueRef.current = handleContinue;
  });

  // Enter avança quando o foco não está em outro controle (evita disparo duplo).
  React.useEffect(() => {
    if (!answered) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Enter' || event.repeat || event.defaultPrevented) return;
      if (dialogRef.current?.open) return;
      const target = event.target;
      if (target instanceof Element && target.closest(INTERACTIVE_TARGET)) return;
      event.preventDefault();
      handleContinueRef.current(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [answered]);

  const handleMove = (result: ApplyMoveSuccess): void => {
    if (card === null || !card.interactive || pending) return;
    const { exercise } = card;
    const token = ++attemptRef.current;
    setPending(true);
    setAnswerPosition({ fen: result.fen, lastMove: { from: result.from, to: result.to } });
    const apply = (correct: boolean | undefined): void => {
      if (attemptRef.current !== token) return; // resposta tardia: o card já mudou
      setPending(false);
      setSession((prev) =>
        prev.queue[0]?.exercise_id === exercise.exercise_id
          ? submitMove(prev, result.uci, correct)
          : prev
      );
    };
    evaluateMoveAnswer(exercise, result.uci, moveValidator).then(apply, () => apply(undefined));
  };

  const handleVerify = (): void => {
    if (selectedChoice === null) return;
    setSession((prev) => submitChoice(prev, selectedChoice));
  };

  const openExitDialog = (): void => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  };

  const percent = progress.total === 0 ? 0 : Math.round((progress.done / progress.total) * 100);
  const modeLabel = mode === 'placement' ? 'Teste de Nivelamento' : 'Lição';

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-ac-bg text-ac-text">
      {hud ? <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pt-2">{hud}</div> : null}
      <header className="mx-auto flex w-full max-w-3xl shrink-0 items-center gap-3 px-4 pt-3 pb-2">
        <JuicyButton
          variant="outline"
          size="md"
          aria-label="Sair da lição"
          onClick={openExitDialog}
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </JuicyButton>
        <div
          role="progressbar"
          aria-label={`Progresso: ${title}`}
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-valuenow={progress.done}
          className="h-3.5 min-w-0 flex-1 overflow-hidden rounded-full bg-ac-border"
        >
          <div
            className="h-full rounded-full bg-ac-success transition-[width] duration-300 ease-out motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </div>
        <span className="shrink-0 rounded-full border-2 border-ac-border px-2.5 py-0.5 text-xs font-extrabold text-ac-text-muted">
          {modeLabel}
        </span>
      </header>

      {card === null ? (
        <LessonCompleteScreen
          mode={mode}
          summary={summary}
          minAccuracyPercent={session.minAccuracyPercent}
          exitHref={exitHref}
          persistError={persistError}
          {...(rewards ? { rewards, onRetryRewards: retryRewards } : {})}
        />
      ) : (
        <>
          <main className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-2 px-4">
            <h1 className="sr-only">{title}</h1>
            <section
              aria-label="Tutor"
              className="flex max-h-[22dvh] shrink-0 items-start gap-3 overflow-y-auto"
            >
              <div className="flex shrink-0 flex-col items-center gap-0.5">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 items-center justify-center rounded-full border-b-4 border-ac-section-lip bg-ac-section-accent font-display text-lg font-bold text-ac-section-fg"
                >
                  {tutor.name.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[5.5rem] text-center text-[11px] font-bold leading-tight text-ac-text-muted">
                  {tutor.name}
                </span>
              </div>
              <div
                ref={tutorRef}
                tabIndex={-1}
                className="min-w-0 flex-1 rounded-2xl border-2 border-ac-border bg-ac-surface px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ac-primary"
              >
                <p className="text-sm font-semibold sm:text-base">{card.exercise.tutor_prompt}</p>
                {card.revealedHints.length > 0 ? (
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-sm text-ac-text-muted">
                    {card.revealedHints.map((hint) => (
                      <li key={hint}>{hint}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </section>

            <div className="min-h-0 flex-1 [container-type:size]">
              <div
                className="mx-auto"
                style={{ width: 'min(100cqw, 100cqh)', height: 'min(100cqw, 100cqh)' }}
              >
                <InteractiveChessboard
                  key={`${card.exercise.exercise_id}:${session.mistakesCount}`}
                  fen={answerPosition?.fen ?? card.presentedFen}
                  orientation={card.orientation}
                  arrows={[...card.arrows]}
                  lastMove={answerPosition?.lastMove ?? card.lastMove ?? null}
                  interactive={card.interactive && !pending}
                  {...(audioPort !== undefined ? { audioPort } : {})}
                  onMove={handleMove}
                  className="max-w-none"
                />
              </div>
            </div>

            {isChoice && card.exercise.choices !== undefined ? (
              <ChoiceList
                key={card.exercise.exercise_id}
                choices={card.exercise.choices}
                selected={selectedChoice}
                disabled={answered}
                onSelect={setSelectedChoice}
              />
            ) : null}
          </main>

          <section
            aria-label="Feedback"
            data-state={card.status}
            className={cn(
              'shrink-0 border-t-4 px-4 pt-3 pb-2',
              card.status === 'correct' && 'border-ac-success bg-ac-success/10',
              card.status === 'wrong' && 'border-ac-danger bg-ac-danger/10',
              card.status === 'awaiting' && 'border-ac-border bg-ac-surface'
            )}
          >
            <div className="mx-auto w-full max-w-3xl">
              <div aria-live="polite" aria-atomic="true">
                {card.status === 'correct' ? (
                  <div className="flex items-start gap-2.5">
                    <Check
                      aria-hidden="true"
                      className="mt-0.5 h-6 w-6 shrink-0 text-ac-text"
                      strokeWidth={3}
                    />
                    <div className="min-w-0">
                      <p className="font-display text-lg font-bold text-ac-text">Muito bem!</p>
                      <p className="text-sm font-semibold text-ac-text">{card.feedback}</p>
                    </div>
                  </div>
                ) : null}
                {card.status === 'wrong' ? (
                  <div className="flex items-start gap-2.5">
                    <TriangleAlert
                      aria-hidden="true"
                      className="mt-0.5 h-6 w-6 shrink-0 text-ac-danger-text"
                    />
                    <div className="min-w-0">
                      <p className="font-display text-lg font-bold text-ac-danger-text">
                        Não foi dessa vez
                      </p>
                      <p className="text-sm font-semibold text-ac-danger-text">{card.feedback}</p>
                      {card.retry === 'end' ? (
                        <p className="text-sm font-semibold text-ac-text-muted">
                          Este desafio voltará no final da lição.
                        </p>
                      ) : null}
                      {card.retry === 'now' ? (
                        <p className="text-sm font-semibold text-ac-text-muted">Tente de novo.</p>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="mt-2 flex items-center justify-between gap-3">
                {card.status === 'awaiting' ? (
                  <>
                    {card.canRequestHint ? (
                      <JuicyButton
                        variant="gold"
                        size="md"
                        onClick={() => setSession((prev) => requestHint(prev))}
                      >
                        Dica
                      </JuicyButton>
                    ) : (
                      <span />
                    )}
                    {isChoice ? (
                      <JuicyButton
                        variant="primary"
                        disabled={selectedChoice === null}
                        onClick={handleVerify}
                      >
                        Verificar
                      </JuicyButton>
                    ) : null}
                  </>
                ) : (
                  <JuicyButton
                    ref={continueRef}
                    variant={card.status === 'correct' ? 'success' : 'danger'}
                    className="ml-auto min-w-[10rem]"
                    // detail 0 = ativação por teclado; cliques/toques reais não são atrasados.
                    onClick={(event) => handleContinue(event.detail === 0)}
                  >
                    Continuar
                  </JuicyButton>
                )}
              </div>
            </div>
          </section>
        </>
      )}

      <ExitDialog dialogRef={dialogRef} exitHref={exitHref} />
      {heartsBlocked && gamification && card !== null ? (
        <OutOfHeartsDialog
          exitHref={exitHref}
          practiceHref={gamification.practiceHref}
          refilling={refilling}
          error={refillError}
          onRefill={handleRefill}
        />
      ) : null}
    </div>
  );
}

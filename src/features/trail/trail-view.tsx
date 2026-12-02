'use client';

import * as React from 'react';
import Link from 'next/link';
import { Check, Lock, Play, SkipForward } from 'lucide-react';
import type {
  LessonDefinition,
  LessonNodeStatus,
  SectionDefinition,
  TrailProgressPort,
  TrailProgressSnapshot,
  TutorId,
} from '@/contracts';
import { computeLessonStatuses, createEmptyTrailProgress } from '@/core';
import type { TrailViewProps } from './trail-types';

const TUTOR_NAMES: Record<TutorId, string> = {
  pipo: 'Pipo, o Escudeiro',
  mina: 'Mina Centelha',
  bastiao: 'Bastião Roque',
  celina: 'Dama Celina',
  kael: 'Grão-Mestre Kael',
};

const STATUS_LABEL: Record<LessonNodeStatus, string> = {
  completed: 'Concluída',
  available: 'Disponível',
  locked: 'Bloqueada',
  skipped: 'Pulada',
};

/** Ciclo senoidal do deslocamento horizontal, em px (reduzido por --trail-scale em telas estreitas). */
const SINE_OFFSETS = [0, 40, 64, 40, 0, -40, -64, -40] as const;

const EMPTY_SNAPSHOT: TrailProgressSnapshot = createEmptyTrailProgress();

const isDone = (status: LessonNodeStatus | undefined) =>
  status === 'completed' || status === 'skipped';

/** Store externo com snapshot em cache (load() devolve cópia nova a cada chamada). */
function createProgressStore(port: TrailProgressPort) {
  let cache: TrailProgressSnapshot | null = null;
  return {
    getSnapshot(): TrailProgressSnapshot | null {
      if (cache === null) {
        try {
          cache = port.load();
        } catch {
          cache = EMPTY_SNAPSHOT;
        }
      }
      return cache;
    },
    /** Sem leitura no servidor: null = ainda não carregado (evita estado falso na 1ª pintura). */
    getServerSnapshot: (): TrailProgressSnapshot | null => null,
    subscribe(onChange: () => void) {
      cache = null; // reinscrição (remontagem/Activity) relê o progresso salvo
      const refresh = () => {
        cache = null;
        onChange();
      };
      const onVisibility = () => {
        if (document.visibilityState === 'visible') refresh();
      };
      window.addEventListener('focus', refresh);
      window.addEventListener('pageshow', refresh);
      document.addEventListener('visibilitychange', onVisibility);
      return () => {
        window.removeEventListener('focus', refresh);
        window.removeEventListener('pageshow', refresh);
        document.removeEventListener('visibilitychange', onVisibility);
      };
    },
  };
}

type FlatNode = { lesson: LessonDefinition; globalIndex: number };

function StatusIcon({ status }: { status: LessonNodeStatus }) {
  const props = { 'aria-hidden': true, className: 'size-7', strokeWidth: 3 } as const;
  if (status === 'completed') return <Check {...props} />;
  if (status === 'locked') return <Lock {...props} />;
  if (status === 'skipped') return <SkipForward {...props} />;
  return <Play {...props} fill="currentColor" />;
}

function nodeColors(status: LessonNodeStatus): string {
  if (status === 'completed') {
    return 'bg-ac-success text-[#131f24] shadow-[0_5px_0_var(--ac-success-lip)]';
  }
  if (status === 'available') {
    return 'bg-ac-section-accent text-ac-section-fg shadow-[0_5px_0_var(--ac-section-lip)]';
  }
  if (status === 'skipped') {
    return 'bg-ac-gold text-[#131f24] shadow-[0_5px_0_var(--ac-gold-lip)]';
  }
  return 'bg-ac-surface-elevated text-ac-text-muted border-2 border-ac-border shadow-[0_5px_0_var(--ac-border)]';
}

export function TrailView({
  sections,
  progressPort,
  lessonHref = (id) => `/aprender/licao/${id}`,
  placementHref = (id) => `/aprender/nivelamento/${id}`,
}: TrailViewProps) {
  const store = React.useMemo(() => createProgressStore(progressPort), [progressPort]);
  const snapshot = React.useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );
  const loading = snapshot === null;
  const progress = snapshot ?? EMPTY_SNAPSHOT;

  const ordered = React.useMemo(
    () => [...sections].sort((a, b) => a.section_number - b.section_number),
    [sections]
  );
  const statuses = React.useMemo(
    () => computeLessonStatuses(ordered, progress),
    [ordered, progress]
  );

  const flatBySection = React.useMemo(() => {
    let index = 0;
    const map = new Map<string, Map<string, FlatNode>>();
    for (const section of ordered) {
      const inner = new Map<string, FlatNode>();
      for (const unit of [...section.units].sort((a, b) => a.order - b.order)) {
        for (const lesson of [...unit.lessons].sort((a, b) => a.order - b.order)) {
          inner.set(lesson.lesson_id, { lesson, globalIndex: index++ });
        }
      }
      map.set(section.section_id, inner);
    }
    return map;
  }, [ordered]);

  const currentLessonId = React.useMemo(() => {
    for (const inner of flatBySection.values()) {
      for (const { lesson } of inner.values()) {
        if (statuses[lesson.lesson_id] === 'available') return lesson.lesson_id;
      }
    }
    return null;
  }, [flatBySection, statuses]);

  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const nodeRefs = React.useRef(new Map<string, HTMLButtonElement>());
  const linkRef = React.useRef<HTMLAnchorElement | null>(null);

  const selectedRef = React.useRef<string | null>(null);

  const select = React.useCallback((id: string) => {
    selectedRef.current = id;
    setSelectedId(id);
  }, []);

  const close = React.useCallback(() => {
    const current = selectedRef.current;
    selectedRef.current = null;
    setSelectedId(null);
    if (current) nodeRefs.current.get(current)?.focus();
  }, []);

  React.useEffect(() => {
    if (!selectedId) return;
    linkRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedId, close]);

  const registerNode = React.useCallback((id: string, el: HTMLButtonElement | null) => {
    if (el) nodeRefs.current.set(id, el);
    else nodeRefs.current.delete(id);
  }, []);

  let selected: LessonDefinition | null = null;
  if (selectedId) {
    for (const inner of flatBySection.values()) {
      const found = inner.get(selectedId);
      if (found) selected = found.lesson;
    }
  }
  const selectedStatus = selected ? statuses[selected.lesson_id] : undefined;
  const bestAccuracy = selected ? progress.lessonBestAccuracy[selected.lesson_id] : undefined;

  return (
    <div
      aria-busy={loading || undefined}
      className="mx-auto w-full max-w-md px-4 pb-56 [--trail-scale:1] max-[399px]:[--trail-scale:0.6]"
    >
      {loading && <p className="sr-only">Carregando sua trilha…</p>}
      {ordered.map((section, sectionIndex) => (
        <SectionBlock
          key={section.section_id}
          section={section}
          previousSections={ordered.slice(0, sectionIndex)}
          flat={flatBySection.get(section.section_id) ?? new Map()}
          statuses={statuses}
          loading={loading}
          currentLessonId={currentLessonId}
          placementHref={placementHref}
          onSelect={select}
          registerNode={registerNode}
        />
      ))}

      {selected && selectedStatus && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="trail-popover-title"
          className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-md px-4 pb-4"
        >
          <div className="rounded-2xl border-2 border-ac-border bg-ac-surface-elevated p-4 shadow-[0_-4px_24px_rgba(0,0,0,0.18)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="trail-popover-title" className="font-display text-lg font-bold">
                  {selected.title}
                </h3>
                <p className="text-sm text-ac-text-muted">{selected.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={close}
                className="min-h-11 min-w-11 rounded-lg text-sm font-bold text-ac-text-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--ac-focus-ring)"
              >
                Fechar
              </button>
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold">
              <li>
                {selected.exercise_ids.length}{' '}
                {selected.exercise_ids.length === 1 ? 'exercício' : 'exercícios'}
              </li>
              <li>~{selected.estimated_minutes} min</li>
              {bestAccuracy !== undefined && <li>Melhor precisão: {bestAccuracy}%</li>}
            </ul>
            <Link
              ref={linkRef}
              href={lessonHref(selected.lesson_id)}
              className="btn-juicy btn-juicy--primary mt-4 min-h-12 w-full rounded-2xl px-6 text-center text-base"
            >
              {selectedStatus === 'available' || selectedStatus === 'skipped'
                ? 'Começar'
                : 'Praticar novamente'}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

type SectionBlockProps = {
  section: SectionDefinition;
  previousSections: SectionDefinition[];
  flat: Map<string, FlatNode>;
  statuses: Record<string, LessonNodeStatus>;
  loading: boolean;
  currentLessonId: string | null;
  placementHref: (sectionId: string) => string;
  onSelect: (lessonId: string) => void;
  registerNode: (lessonId: string, el: HTMLButtonElement | null) => void;
};

function SectionBlock({
  section,
  previousSections,
  flat,
  statuses,
  loading,
  currentLessonId,
  placementHref,
  onSelect,
  registerNode,
}: SectionBlockProps) {
  const total = flat.size;
  const done = [...flat.keys()].filter((id) => isDone(statuses[id])).length;
  const previousPending = previousSections.some((prev) =>
    prev.units.some((unit) => unit.lessons.some((l) => !isDone(statuses[l.lesson_id])))
  );
  const showPlacement = !loading && Boolean(section.placement_test) && previousPending;
  const progressLabel = `Progresso da seção ${section.section_number}: ${section.title}`;

  return (
    <section data-section={section.section_number} aria-label={section.title} className="mt-6">
      {showPlacement && section.placement_test && (
        <div className="mb-4 rounded-2xl border-2 border-ac-gold bg-ac-surface-elevated p-4">
          <h2 className="font-display text-lg font-bold">Já sabe o básico? Pule para cá!</h2>
          <p className="mt-1 text-sm text-ac-text-muted">
            Faça o teste de nivelamento e acerte pelo menos{' '}
            {section.placement_test.min_accuracy_percent}% para liberar esta seção.
          </p>
          <Link
            href={placementHref(section.section_id)}
            className="btn-juicy btn-juicy--gold mt-3 min-h-12 w-full rounded-2xl px-6 text-center text-base"
          >
            Fazer teste de nivelamento
          </Link>
        </div>
      )}

      <header className="rounded-2xl bg-ac-section-accent p-4 text-ac-section-fg shadow-[0_5px_0_var(--ac-section-lip)]">
        <p className="text-xs font-extrabold uppercase tracking-wide">
          Seção {section.section_number} ·{' '}
          <span>
            {section.elo_range.min}–{section.elo_range.max} Elo
          </span>
        </p>
        <h2 className="font-display text-xl font-bold">{section.title}</h2>
        <p className="text-sm font-bold">Tutor: {TUTOR_NAMES[section.tutor_id]}</p>
        {!loading && (
          <div className="mt-3 flex items-center gap-3">
            <div
              role="progressbar"
              aria-label={progressLabel}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={done}
              aria-valuetext={`${done} de ${total} lições`}
              className="h-3 flex-1 overflow-hidden rounded-full bg-current/25"
            >
              <div
                className="h-full rounded-full bg-current"
                style={{ width: `${total === 0 ? 0 : (done / total) * 100}%` }}
              />
            </div>
            <span className="text-xs font-extrabold tabular-nums">
              {done}/{total}
            </span>
          </div>
        )}
      </header>

      {[...section.units]
        .sort((a, b) => a.order - b.order)
        .map((unit) => (
          <div key={unit.unit_id} className="mt-6">
            <div className="rounded-xl border-2 border-ac-border bg-ac-surface px-3 py-2">
              <h3 className="font-display text-base font-bold">{unit.title}</h3>
              <p className="text-sm text-ac-text-muted">{unit.description}</p>
            </div>
            <ol className="mt-4 flex flex-col items-center gap-5">
              {[...unit.lessons]
                .sort((a, b) => a.order - b.order)
                .map((lesson) => {
                  const entry = flat.get(lesson.lesson_id);
                  if (!entry) return null;
                  const status = statuses[lesson.lesson_id] ?? 'locked';
                  const locked = status === 'locked';
                  const offset = SINE_OFFSETS[entry.globalIndex % SINE_OFFSETS.length];
                  if (loading) {
                    return (
                      <li
                        key={lesson.lesson_id}
                        aria-hidden="true"
                        className="relative flex size-16 items-center justify-center"
                        style={{
                          transform: `translateX(calc(var(--trail-scale, 1) * ${offset}px))`,
                        }}
                      >
                        <div className="mb-[5px] size-16 rounded-full bg-ac-border motion-safe:animate-pulse" />
                      </li>
                    );
                  }
                  const isCurrent = lesson.lesson_id === currentLessonId;
                  return (
                    <li
                      key={lesson.lesson_id}
                      className="relative flex size-16 items-center justify-center"
                      style={{ transform: `translateX(calc(var(--trail-scale, 1) * ${offset}px))` }}
                    >
                      {isCurrent && (
                        <span
                          aria-hidden="true"
                          className="absolute -inset-1.5 rounded-full border-4 border-ac-section-accent opacity-60 motion-safe:animate-ping"
                        />
                      )}
                      <button
                        type="button"
                        ref={(el) => registerNode(lesson.lesson_id, el)}
                        aria-label={`Lição ${entry.globalIndex + 1}: ${lesson.title} — ${STATUS_LABEL[status]}`}
                        aria-disabled={locked || undefined}
                        data-status={status}
                        onClick={locked ? undefined : () => onSelect(lesson.lesson_id)}
                        className={`relative mb-[5px] flex size-16 items-center justify-center rounded-full transition-[transform,box-shadow] duration-100 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--ac-focus-ring) motion-reduce:transition-none ${nodeColors(status)} ${
                          locked
                            ? 'cursor-not-allowed'
                            : 'cursor-pointer active:translate-y-[5px] active:shadow-none'
                        }`}
                      >
                        <StatusIcon status={status} />
                      </button>
                    </li>
                  );
                })}
            </ol>
          </div>
        ))}
    </section>
  );
}

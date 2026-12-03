import * as React from 'react';
import type { AccountSummary as AccountSummaryData } from './account-types';

function Stat({ label, value }: { label: string; value: string }): React.JSX.Element {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl border-2 border-ac-border bg-ac-bg p-3 text-center">
      <dt className="text-sm font-bold text-ac-text-muted">{label}</dt>
      <dd className="font-mono text-2xl font-bold tabular-nums">{value}</dd>
    </div>
  );
}

const show = (n: number | undefined): string => (n === undefined ? '—' : String(n));

/** Resumo: XP total, ofensiva atual e lições concluídas (`null` = carregando/indisponível). */
export function AccountSummary({
  summary,
}: {
  summary: AccountSummaryData | null;
}): React.JSX.Element {
  return (
    <section aria-labelledby="summary-title" className="flex flex-col gap-3">
      <h2 id="summary-title" className="font-display text-xl font-bold">
        Seu resumo
      </h2>
      <dl className="grid grid-cols-3 gap-2">
        <Stat label="XP total" value={show(summary?.xpTotal)} />
        <Stat label="Ofensiva atual" value={show(summary?.streakCount)} />
        <Stat label="Lições concluídas" value={show(summary?.completedLessons)} />
      </dl>
    </section>
  );
}

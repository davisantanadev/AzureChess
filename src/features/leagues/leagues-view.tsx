import * as React from 'react';
import { ArrowDown, ArrowUp, Castle, Crown, Gem, Shield, Sparkles, Swords } from 'lucide-react';
import type { LeagueCohortView, LeagueStandingEntry, LeagueTier } from '@/contracts';
import { cn } from '@/shared/lib/cn';
import { formatTimeRemaining, LEAGUE_TIER_LABELS, LEAGUE_TIER_ORDER } from './league-tiers';

const TIER_ICONS: Record<LeagueTier, React.ComponentType<{ className?: string }>> = {
  peao: Shield,
  cavalo: Swords,
  bispo: Sparkles,
  torre: Castle,
  dama: Gem,
  grande_mestre: Crown,
};

export type LeaguesViewProps =
  | { status: 'loading'; nowMs: number }
  | { status: 'error'; nowMs: number; onRetry?: () => void }
  | { status: 'ready'; nowMs: number; view: LeagueCohortView };

function TierHeader({
  current,
  endsAtMs,
  nowMs,
}: {
  current: LeagueTier | null;
  endsAtMs: number | null;
  nowMs: number;
}): React.JSX.Element {
  return (
    <section aria-label="Divisões" className="space-y-3">
      <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {LEAGUE_TIER_ORDER.map((tier) => {
          const Icon = TIER_ICONS[tier];
          const isCurrent = tier === current;
          return (
            <li
              key={tier}
              aria-current={isCurrent ? 'true' : undefined}
              className={cn(
                'flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1 py-2 text-center',
                isCurrent
                  ? 'border-ac-primary bg-ac-primary/15 shadow-[0_3px_0_var(--ac-primary-lip)]'
                  : 'border-ac-border bg-ac-surface text-ac-text-muted'
              )}
            >
              <Icon className="h-6 w-6" aria-hidden="true" />
              <span className="font-display text-xs font-bold text-ac-text">
                {LEAGUE_TIER_LABELS[tier]}
              </span>
              {isCurrent ? (
                <span className="text-[0.7rem] font-extrabold text-ac-text">Sua divisão</span>
              ) : null}
            </li>
          );
        })}
      </ol>
      {endsAtMs !== null ? (
        <p className="font-display text-sm font-bold text-ac-text-muted">
          {formatTimeRemaining(endsAtMs, nowMs)}
        </p>
      ) : null}
    </section>
  );
}

function ZoneBadge({ zone }: { zone: LeagueStandingEntry['zone'] }): React.JSX.Element | null {
  if (zone === 'promotion') {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg border-2 border-ac-success px-1.5 py-0.5 text-xs font-extrabold text-ac-text">
        <ArrowUp className="h-3.5 w-3.5 text-ac-success" aria-hidden="true" />
        Zona de Promoção
      </span>
    );
  }
  if (zone === 'demotion') {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg border-2 border-ac-danger px-1.5 py-0.5 text-xs font-extrabold text-ac-danger-text">
        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
        Zona de Rebaixamento
      </span>
    );
  }
  return null;
}

function Standings({ entries }: { entries: LeagueStandingEntry[] }): React.JSX.Element {
  return (
    <ol aria-label="Classificação da semana" className="space-y-2">
      {entries.map((entry) => (
        <li
          key={entry.userId}
          aria-current={entry.isCurrentUser ? 'true' : undefined}
          className={cn(
            'flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border-2 bg-ac-surface px-3 py-2',
            entry.zone === 'promotion' && 'border-l-8 border-ac-success',
            entry.zone === 'demotion' && 'border-l-8 border-ac-danger',
            entry.zone === 'safe' && 'border-ac-border',
            entry.isCurrentUser && 'bg-ac-primary/15 ring-2 ring-ac-primary'
          )}
        >
          <span className="w-8 shrink-0 font-display text-lg font-bold text-ac-text">
            <span className="sr-only">Posição </span>
            {entry.rank}
          </span>
          <span className="min-w-0 flex-1 truncate font-bold text-ac-text">
            {entry.displayName}
            {entry.isCurrentUser ? (
              <span className="ml-2 rounded-lg bg-ac-primary px-1.5 py-0.5 text-xs font-extrabold text-[#131f24]">
                Você
              </span>
            ) : null}
          </span>
          <ZoneBadge zone={entry.zone} />
          <span className="shrink-0 text-sm font-extrabold text-ac-text">{entry.weeklyXp} XP</span>
        </li>
      ))}
    </ol>
  );
}

/** Tela de Ligas Semanais (apresentacional): dados e relógio chegam por props. */
export function LeaguesView(props: LeaguesViewProps): React.JSX.Element {
  const { nowMs } = props;
  const view = props.status === 'ready' ? props.view : null;
  const hasXp = view ? view.standings.some((s) => s.weeklyXp > 0) : false;
  return (
    <div className="space-y-5">
      <TierHeader current={view?.tier ?? null} endsAtMs={view?.endsAtMs ?? null} nowMs={nowMs} />
      {props.status === 'loading' ? (
        <p role="status" className="text-ac-text-muted">
          Carregando a liga...
        </p>
      ) : null}
      {props.status === 'error' ? (
        <div role="alert" className="space-y-2 rounded-2xl border-2 border-ac-danger p-4">
          <p className="font-bold text-ac-danger-text">
            Não foi possível carregar a liga. Verifique sua conexão e tente de novo.
          </p>
          {props.onRetry ? (
            <button
              type="button"
              onClick={props.onRetry}
              className="min-h-11 rounded-xl border-2 border-ac-border bg-ac-surface-elevated px-4 font-display text-sm font-bold text-ac-text focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-focus-ring)]"
            >
              Tentar de novo
            </button>
          ) : null}
        </div>
      ) : null}
      {view && !hasXp ? (
        <p className="rounded-2xl border-2 border-ac-border bg-ac-surface p-4 font-bold text-ac-text">
          Conclua uma lição para entrar na liga desta semana
        </p>
      ) : null}
      {view && hasXp ? <Standings entries={view.standings} /> : null}
    </div>
  );
}

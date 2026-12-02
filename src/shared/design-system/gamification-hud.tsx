import * as React from 'react';
import Link from 'next/link';
import {
  Flame,
  Gem,
  Heart,
  Infinity as InfinityIcon,
  Snowflake,
  TriangleAlert,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import type { GamificationHudProps } from './gamification-hud-types';

const CHIP =
  'inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-ac-border bg-ac-surface px-3 text-sm font-extrabold text-ac-text';
const CHIP_COMPACT =
  'inline-flex min-h-[44px] items-center gap-1 rounded-2xl border-2 border-ac-border bg-ac-surface px-2 text-xs font-extrabold text-ac-text';

/**
 * `density` existe só no componente (o contrato `GamificationHudProps` não muda). `compact` não
 * quebra linha a 320px e omite o chip da conta (usado dentro do player de lição).
 */
export type GamificationHudComponentProps = GamificationHudProps & {
  density?: 'regular' | 'compact';
};

/** Formata a espera até o próximo coração em pt-BR ("2 h 15 min"). */
export function formatRefillWait(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

/**
 * HUD compacto de gamificação (apresentacional): ofensiva, corações, gemas e chip da conta.
 * Estado vem de fora (Composition Root); nenhuma cor é o único portador de significado.
 */
export function GamificationHud({
  data,
  accountHref,
  className,
  density = 'regular',
}: GamificationHudComponentProps): React.JSX.Element {
  const compact = density === 'compact';
  const chip = compact ? CHIP_COMPACT : CHIP;
  const wrapper = cn('flex items-center gap-2', compact ? 'flex-nowrap' : 'flex-wrap', className);

  if (data.status === 'loading') {
    return (
      <div
        role="group"
        aria-label="Seu progresso"
        aria-busy="true"
        data-density={density}
        className={wrapper}
      >
        <span className="sr-only">Carregando seu progresso…</span>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            aria-hidden="true"
            className="h-11 w-16 rounded-2xl bg-ac-border motion-safe:animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (data.status === 'unavailable') {
    return (
      <div role="group" aria-label="Seu progresso" data-density={density} className={wrapper}>
        <span className="sr-only">Estatísticas indisponíveis no momento.</span>
        <Link href={accountHref} className={chip}>
          Conta
        </Link>
      </div>
    );
  }

  const { streak, hearts, gems, account } = data;
  const streakLabel = `Ofensiva de ${streak.count} ${streak.count === 1 ? 'dia' : 'dias'}`;
  const waitText =
    !hearts.isPremium && hearts.nextRefillInMs !== null && hearts.current < hearts.max
      ? formatRefillWait(hearts.nextRefillInMs)
      : null;
  const refill = waitText ? `Próximo coração em ${waitText}` : null;
  const heartsLabel = hearts.isPremium
    ? 'Corações ilimitados (Premium)'
    : `Corações: ${hearts.current} de ${hearts.max}`;

  return (
    <div role="group" aria-label="Seu progresso" data-density={density} className={wrapper}>
      <ul className={cn('flex items-center gap-2', compact ? 'flex-nowrap' : 'flex-wrap')}>
        <li className={chip}>
          <Flame aria-hidden="true" className="h-5 w-5 text-ac-streak" fill="currentColor" />
          <span aria-hidden="true">{streak.count}</span>
          <span className="sr-only">{streakLabel}</span>
        </li>
        {streak.freezes > 0 ? (
          <li className={chip}>
            <Snowflake aria-hidden="true" className="h-5 w-5 text-ac-primary" />
            <span aria-hidden="true">
              {streak.freezes}/{streak.maxFreezes}
            </span>
            <span className="sr-only">
              Streak Freeze ativo: {streak.freezes} de {streak.maxFreezes}
            </span>
          </li>
        ) : null}
        {streak.atRisk ? (
          <li className={cn(chip, 'text-ac-danger-text')}>
            <TriangleAlert aria-hidden="true" className="h-5 w-5" />
            <span>Ofensiva em risco</span>
          </li>
        ) : null}
        <li className={chip} title={refill ?? undefined}>
          <Heart aria-hidden="true" className="h-5 w-5 text-ac-danger" fill="currentColor" />
          {hearts.isPremium ? (
            <InfinityIcon aria-hidden="true" className="h-5 w-5" />
          ) : (
            <span aria-hidden="true">
              {hearts.current}/{hearts.max}
            </span>
          )}
          {waitText ? (
            <span
              aria-hidden="true"
              className="text-[11px] font-semibold whitespace-nowrap text-ac-text-muted"
            >
              +1 em {waitText}
            </span>
          ) : null}
          <span className="sr-only">
            {heartsLabel}.{refill ? ` ${refill}.` : ''}
          </span>
        </li>
        <li className={chip}>
          <Gem aria-hidden="true" className="h-5 w-5 text-ac-primary" />
          <span aria-hidden="true">{gems}</span>
          <span className="sr-only">{gems === 1 ? '1 gema' : `${gems} gemas`}</span>
        </li>
      </ul>
      {compact ? null : (
        <Link href={accountHref} className={cn(chip, 'ml-auto hover:border-ac-primary')}>
          {account.kind === 'guest' ? 'Convidado · Salvar progresso' : account.name}
        </Link>
      )}
    </div>
  );
}

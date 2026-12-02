import * as React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GamificationHud } from '@/shared/design-system/gamification-hud';
import type { GamificationHudData } from '@/shared/design-system/gamification-hud-types';

type Ready = Extract<GamificationHudData, { status: 'ready' }>;

function ready(overrides: Partial<Ready> = {}): Ready {
  return {
    status: 'ready',
    streak: { count: 7, atRisk: false, freezes: 0, maxFreezes: 2 },
    hearts: { current: 3, max: 5, isPremium: false, nextRefillInMs: null },
    gems: 120,
    account: { kind: 'guest' },
    ...overrides,
  };
}

afterEach(cleanup);

describe('GamificationHud', () => {
  it('mostra ofensiva, corações, gemas e chip de convidado com link para a conta', () => {
    render(<GamificationHud data={ready()} accountHref="/conta" />);
    expect(screen.getByText('Ofensiva de 7 dias')).toBeInTheDocument();
    expect(screen.getByText(/Corações: 3 de 5/)).toBeInTheDocument();
    expect(screen.getByText('120 gemas')).toBeInTheDocument();
    const chip = screen.getByRole('link', { name: 'Convidado · Salvar progresso' });
    expect(chip).toHaveAttribute('href', '/conta');
  });

  it('mostra o nome do membro no chip', () => {
    render(
      <GamificationHud
        data={ready({ account: { kind: 'member', name: 'Ana' } })}
        accountHref="/conta"
      />
    );
    expect(screen.getByRole('link', { name: 'Ana' })).toHaveAttribute('href', '/conta');
  });

  it('descreve a próxima recarga em pt-BR', () => {
    const ms = (2 * 60 + 15) * 60_000;
    render(
      <GamificationHud
        data={ready({ hearts: { current: 2, max: 5, isPremium: false, nextRefillInMs: ms } })}
        accountHref="/conta"
      />
    );
    expect(screen.getByText(/Próximo coração em 2 h 15 min/)).toBeInTheDocument();
  });

  it('Premium mostra corações ilimitados e nenhuma recarga', () => {
    render(
      <GamificationHud
        data={ready({ hearts: { current: 5, max: 5, isPremium: true, nextRefillInMs: 60_000 } })}
        accountHref="/conta"
      />
    );
    expect(screen.getByText(/Corações ilimitados/)).toBeInTheDocument();
    expect(screen.queryByText(/Próximo coração/)).toBeNull();
  });

  it('indica Streak Freeze ativo e ofensiva em risco com texto', () => {
    render(
      <GamificationHud
        data={ready({ streak: { count: 3, atRisk: true, freezes: 1, maxFreezes: 2 } })}
        accountHref="/conta"
      />
    );
    expect(screen.getByText('Streak Freeze ativo: 1 de 2')).toBeInTheDocument();
    expect(screen.getByText('Ofensiva em risco')).toBeInTheDocument();
  });

  it('loading exibe esqueleto com aria-busy', () => {
    render(<GamificationHud data={{ status: 'loading' }} accountHref="/conta" />);
    expect(screen.getByRole('group', { name: 'Seu progresso' })).toHaveAttribute(
      'aria-busy',
      'true'
    );
  });

  it('mostra visivelmente o tempo até o próximo coração', () => {
    const ms = (2 * 60 + 15) * 60_000;
    render(
      <GamificationHud
        data={ready({ hearts: { current: 2, max: 5, isPremium: false, nextRefillInMs: ms } })}
        accountHref="/conta"
      />
    );
    expect(screen.getByText('+1 em 2 h 15 min')).toBeInTheDocument();
  });

  it('não mostra o tempo com corações cheios', () => {
    render(
      <GamificationHud
        data={ready({ hearts: { current: 5, max: 5, isPremium: false, nextRefillInMs: 60_000 } })}
        accountHref="/conta"
      />
    );
    expect(screen.queryByText(/^\+1 em/)).toBeNull();
  });

  it('density compact marca o grupo, omite o chip da conta e mantém o tempo visível', () => {
    render(
      <GamificationHud
        density="compact"
        data={ready({ hearts: { current: 2, max: 5, isPremium: false, nextRefillInMs: 60_000 } })}
        accountHref="/conta"
      />
    );
    expect(screen.getByRole('group', { name: 'Seu progresso' })).toHaveAttribute(
      'data-density',
      'compact'
    );
    expect(screen.getByText('+1 em 1 min')).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('unavailable oculta números e mantém o link da conta', () => {
    render(<GamificationHud data={{ status: 'unavailable' }} accountHref="/conta" />);
    expect(screen.queryByText(/gemas|Corações|Ofensiva de/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Conta' })).toHaveAttribute('href', '/conta');
  });
});

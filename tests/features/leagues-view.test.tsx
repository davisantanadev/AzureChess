import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LeagueCohortView, LeagueStandingEntry } from '@/contracts';
import { formatTimeRemaining } from '@/features/leagues/league-tiers';
import { LeaguesView } from '@/features/leagues/leagues-view';

const DAY = 86_400_000;
const HOUR = 3_600_000;
const NOW = 1_000_000_000;

function entry(rank: number, overrides: Partial<LeagueStandingEntry> = {}): LeagueStandingEntry {
  return {
    userId: `u${rank}`,
    displayName: `Jogador ${rank}`,
    weeklyXp: 100 - rank,
    updatedAtMs: 1,
    rank,
    zone: 'safe',
    isCurrentUser: false,
    ...overrides,
  };
}

const view: LeagueCohortView = {
  cohortId: 'c1',
  weekKey: '2026-W49',
  tier: 'torre',
  endsAtMs: NOW + 3 * DAY + 4 * HOUR,
  standings: [
    entry(1, { zone: 'promotion' }),
    entry(2, { zone: 'safe', isCurrentUser: true, displayName: 'Davi' }),
    entry(3, { zone: 'demotion' }),
  ],
};

describe('LeaguesView', () => {
  afterEach(cleanup);

  it('mostra as 6 divisões e destaca a atual com texto', () => {
    render(<LeaguesView status="ready" nowMs={NOW} view={view} />);
    const tiers = within(screen.getByRole('region', { name: 'Divisões' })).getAllByRole('listitem');
    expect(tiers.map((t) => t.textContent?.replace('Sua divisão', ''))).toEqual([
      'Peão',
      'Cavalo',
      'Bispo',
      'Torre',
      'Dama',
      'Grande Mestre',
    ]);
    expect(screen.getAllByText('Sua divisão')).toHaveLength(1);
    expect(screen.getByText('Sua divisão').closest('li')).toHaveAttribute('aria-current', 'true');
  });

  it('exibe contagem regressiva a partir de nowMs fixo', () => {
    render(<LeaguesView status="ready" nowMs={NOW} view={view} />);
    expect(screen.getByText('Termina em 3 d 4 h')).toBeInTheDocument();
  });

  it('formata horas, minutos e semana encerrada', () => {
    expect(formatTimeRemaining(NOW + 5 * HOUR + 10 * 60_000, NOW)).toBe('Termina em 5 h 10 min');
    expect(formatTimeRemaining(NOW + 12 * 60_000, NOW)).toBe('Termina em 12 min');
    expect(formatTimeRemaining(NOW, NOW)).toBe('Semana encerrada');
  });

  it('lista a coorte com zonas em texto e a linha do usuário', () => {
    render(<LeaguesView status="ready" nowMs={NOW} view={view} />);
    const list = screen.getByRole('list', { name: 'Classificação da semana' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    expect(within(rows[0]!).getByText('Zona de Promoção')).toBeInTheDocument();
    expect(within(rows[2]!).getByText('Zona de Rebaixamento')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Você')).toBeInTheDocument();
    expect(rows[1]).toHaveAttribute('aria-current', 'true');
    expect(within(rows[1]!).getByText('98 XP')).toBeInTheDocument();
    expect(within(rows[1]!).queryByText(/Zona de/)).not.toBeInTheDocument();
  });

  it('mostra estado vazio quando ninguém tem XP na semana', () => {
    const empty = { ...view, standings: [entry(1, { weeklyXp: 0, isCurrentUser: true })] };
    render(<LeaguesView status="ready" nowMs={NOW} view={empty} />);
    expect(
      screen.getByText('Conclua uma lição para entrar na liga desta semana')
    ).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Classificação da semana' })).not.toBeInTheDocument();
  });

  it('mostra carregando', () => {
    render(<LeaguesView status="loading" nowMs={NOW} />);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando a liga');
  });

  it('mostra erro com ação de tentar de novo', async () => {
    const onRetry = vi.fn();
    render(<LeaguesView status="error" nowMs={NOW} onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar a liga');
    screen.getByRole('button', { name: 'Tentar de novo' }).click();
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe('LeaguesView: contraste do selo "Você"', () => {
  afterEach(cleanup);

  const lum = (hex: string) => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) =>
    (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

  it('usa tinta escura (#131F24) sobre ac-primary (#1CB0F6), não branco', () => {
    render(<LeaguesView status="ready" nowMs={NOW} view={view} />);
    const badge = screen.getByText('Você');
    expect(badge.className).toContain('bg-ac-primary');
    expect(badge.className).toContain('text-[#131f24]');
    expect(badge.className).not.toContain('text-white');
    expect(ratio('#131f24', '#1cb0f6')).toBeGreaterThanOrEqual(4.5);
  });
});

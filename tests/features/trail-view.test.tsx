import * as React from 'react';
import { readFileSync } from 'node:fs';
import { renderToString } from 'react-dom/server';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import sec01 from '../../content/trail/sec_01.json';
import sec02 from '../../content/trail/sec_02.json';
import type { SectionDefinition, TrailProgressPort, TrailProgressSnapshot } from '@/contracts';
import { createEmptyTrailProgress } from '@/core';
import { TrailView } from '@/features/trail/trail-view';

const sections = [sec01, sec02] as unknown as SectionDefinition[];

function fakePort(partial: Partial<TrailProgressSnapshot> = {}): TrailProgressPort {
  const snapshot = { ...createEmptyTrailProgress(), ...partial };
  return {
    load: vi.fn(() => structuredClone(snapshot)),
    save: vi.fn(),
    reset: vi.fn(),
  };
}

function node(n: number, status: string) {
  return screen.getByRole('button', { name: new RegExp(`^Lição ${n}: .* — ${status}$`) });
}

afterEach(cleanup);

describe('TrailView', () => {
  it('estado inicial: só a lição 1 disponível, demais bloqueadas', () => {
    render(<TrailView sections={sections} progressPort={fakePort()} />);
    expect(node(1, 'Disponível')).toBeInTheDocument();
    for (const n of [2, 3, 6, 7, 12]) {
      expect(node(n, 'Bloqueada')).toHaveAttribute('aria-disabled', 'true');
    }
  });

  it('mostra banner da seção com Elo, tutor e unidades', () => {
    const { container } = render(<TrailView sections={sections} progressPort={fakePort()} />);
    expect(container.querySelector('[data-section="1"]')).not.toBeNull();
    expect(container.querySelector('[data-section="2"]')).not.toBeNull();
    expect(screen.getByText('0–400 Elo')).toBeInTheDocument();
    expect(screen.getByText(/Pipo, o Escudeiro/)).toBeInTheDocument();
    expect(screen.getByText(/Mina Centelha/)).toBeInTheDocument();
    expect(screen.getByText('Conhecendo o Tabuleiro e as Peças')).toBeInTheDocument();
  });

  it('lição 1 concluída libera a lição 2 e atualiza a barra de progresso', () => {
    render(
      <TrailView
        sections={sections}
        progressPort={fakePort({ completedLessonIds: ['lesson_01'] })}
      />
    );
    expect(node(1, 'Concluída')).toBeInTheDocument();
    expect(node(2, 'Disponível')).toBeInTheDocument();
    const bars = screen.getAllByRole('progressbar');
    expect(bars[0]).toHaveAttribute('aria-valuenow', '1');
    expect(bars[0]).toHaveAttribute('aria-valuemax', '6');
    expect(bars[0]).toHaveAccessibleName(/Primeiros Passos/);
  });

  it('unidades puladas deixam a sec_01 Pulada e liberam a lição 7', () => {
    render(
      <TrailView
        sections={sections}
        progressPort={fakePort({ skippedUnitIds: ['unit_01', 'unit_02', 'unit_03'] })}
      />
    );
    for (const n of [1, 2, 3, 4, 5, 6]) expect(node(n, 'Pulada')).toBeInTheDocument();
    expect(node(7, 'Disponível')).toBeInTheDocument();
    expect(screen.getAllByRole('progressbar')[0]).toHaveAttribute('aria-valuenow', '6');
  });

  it('card de nivelamento aparece com seção anterior incompleta e some ao concluir', () => {
    const { unmount } = render(<TrailView sections={sections} progressPort={fakePort()} />);
    expect(screen.getByText('Já sabe o básico? Pule para cá!')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /nivelamento|fazer teste/i })).toHaveAttribute(
      'href',
      '/aprender/nivelamento/sec_02'
    );
    unmount();
    render(
      <TrailView
        sections={sections}
        progressPort={fakePort({ skippedUnitIds: ['unit_01', 'unit_02', 'unit_03'] })}
      />
    );
    expect(screen.queryByText('Já sabe o básico? Pule para cá!')).toBeNull();
  });

  it('abre popover com detalhes, Começar com href certo, e Escape devolve o foco', async () => {
    const user = userEvent.setup();
    render(<TrailView sections={sections} progressPort={fakePort()} />);
    const n1 = node(1, 'Disponível');
    await user.click(n1);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Torre, Bispo e Dama')).toBeInTheDocument();
    expect(within(dialog).getByText(/\d+ exercícios?/)).toBeInTheDocument();
    expect(within(dialog).getByText(/~\d+ min/)).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Começar' })).toHaveAttribute(
      'href',
      '/aprender/licao/lesson_01'
    );
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(n1).toHaveFocus();
  });

  it('lição concluída mostra Praticar novamente e melhor precisão', async () => {
    const user = userEvent.setup();
    render(
      <TrailView
        sections={sections}
        progressPort={fakePort({
          completedLessonIds: ['lesson_01'],
          lessonBestAccuracy: { lesson_01: 90 },
        })}
      />
    );
    await user.click(node(1, 'Concluída'));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/90%/)).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Praticar novamente' })).toHaveAttribute(
      'href',
      '/aprender/licao/lesson_01'
    );
  });

  it('respeita lessonHref customizado', async () => {
    const user = userEvent.setup();
    render(
      <TrailView
        sections={sections}
        progressPort={fakePort()}
        lessonHref={(id) => `/x/${id}`}
        placementHref={(id) => `/p/${id}`}
      />
    );
    expect(screen.getByRole('link', { name: /nivelamento|fazer teste/i })).toHaveAttribute(
      'href',
      '/p/sec_02'
    );
    await user.click(node(1, 'Disponível'));
    expect(screen.getByRole('link', { name: 'Começar' })).toHaveAttribute('href', '/x/lesson_01');
  });

  it('nó bloqueado não abre nada', async () => {
    const user = userEvent.setup();
    render(<TrailView sections={sections} progressPort={fakePort()} />);
    await user.click(node(2, 'Bloqueada'));
    fireEvent.keyDown(node(2, 'Bloqueada'), { key: 'Enter' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('recarrega o progresso ao voltar o foco da aba', () => {
    const snapshot = createEmptyTrailProgress();
    const port: TrailProgressPort = {
      load: vi.fn(() => structuredClone(snapshot)),
      save: vi.fn(),
      reset: vi.fn(),
    };
    render(<TrailView sections={sections} progressPort={port} />);
    expect(node(2, 'Bloqueada')).toBeInTheDocument();
    snapshot.completedLessonIds.push('lesson_01');
    React.act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(node(2, 'Disponível')).toBeInTheDocument();
  });
});

describe('TrailView — revisão independente', () => {
  it('primeira pintura (servidor): estado neutro, aria-busy, sem nivelamento nem nós interativos', () => {
    const html = renderToString(<TrailView sections={sections} progressPort={fakePort()} />);
    const host = document.createElement('div');
    host.innerHTML = html;
    expect(host.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(host.textContent).not.toContain('Já sabe o básico');
    expect(host.querySelector('button')).toBeNull();
    expect(host.querySelectorAll('li').length).toBeGreaterThan(0);
  });

  it('após a leitura do cliente, remove aria-busy e mostra os nós', () => {
    const { container } = render(<TrailView sections={sections} progressPort={fakePort()} />);
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
    expect(node(1, 'Disponível')).toBeInTheDocument();
  });

  it('reinscrição (Activity oculta/mostra) relê o progresso salvo', () => {
    const snapshot = createEmptyTrailProgress();
    const port: TrailProgressPort = {
      load: vi.fn(() => structuredClone(snapshot)),
      save: vi.fn(),
      reset: vi.fn(),
    };
    const ui = (mode: 'visible' | 'hidden') => (
      <React.Activity mode={mode}>
        <TrailView sections={sections} progressPort={port} />
      </React.Activity>
    );
    const { rerender } = render(ui('visible'));
    expect(node(2, 'Bloqueada')).toBeInTheDocument();
    rerender(ui('hidden'));
    snapshot.completedLessonIds.push('lesson_01');
    rerender(ui('visible'));
    expect(node(2, 'Disponível')).toBeInTheDocument();
  });

  it('nó Pulada oferece Começar, não Praticar novamente', async () => {
    const user = userEvent.setup();
    render(
      <TrailView
        sections={sections}
        progressPort={fakePort({ skippedUnitIds: ['unit_01', 'unit_02', 'unit_03'] })}
      />
    );
    await user.click(node(1, 'Pulada'));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('link', { name: 'Começar' })).toBeInTheDocument();
    expect(within(dialog).queryByText('Praticar novamente')).toBeNull();
  });

  it('botão Fechar usa o anel de foco do design system e devolve o foco ao nó', async () => {
    const user = userEvent.setup();
    render(<TrailView sections={sections} progressPort={fakePort()} />);
    const n1 = node(1, 'Disponível');
    await user.click(n1);
    const close = screen.getByRole('button', { name: 'Fechar' });
    expect(close.className).toContain('outline-(--ac-focus-ring)');
    await user.click(close);
    expect(n1).toHaveFocus();
  });

  it('ícone do nó concluído usa tinta escura (contraste >= 3:1 sobre o verde)', () => {
    render(
      <TrailView
        sections={sections}
        progressPort={fakePort({ completedLessonIds: ['lesson_01'] })}
      />
    );
    expect(node(1, 'Concluída').className).toContain('text-[#131f24]');
    expect(node(1, 'Concluída').className).not.toContain('text-white');
  });
});

describe('tokens de seção — contraste WCAG', () => {
  const css = readFileSync('src/app/globals.css', 'utf-8');
  const token = (name: string) => {
    const m = css.match(new RegExp(`--ac-${name}:\\s*(#[0-9a-fA-F]{6})`));
    if (!m) throw new Error(`token ${name} ausente`);
    return m[1] as string;
  };
  const lum = (hex: string) => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => {
    const x = lum(a);
    const y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };

  it.each([1, 2, 3, 4, 5, 6])('seção %i: fg sobre fundo >= 4,5:1', (n) => {
    expect(ratio(token(`section-${n}-fg`), token(`section-${n}`))).toBeGreaterThanOrEqual(4.5);
  });
});

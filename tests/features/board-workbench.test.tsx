import * as React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AudioSfxPort, ChessSoundEvent } from '@/core/ports/audio-port';
import { loadChessPosition } from '@/core';
import DesignSystemPage from '@/app/design-system/page';
import { BoardWorkbench } from '@/features/board-workbench/board-workbench';
import { PRESET_POSITIONS } from '@/features/board-workbench/preset-positions';
import { BoardPreferencesProvider } from '@/shared/design-system/board-preferences-context';

function createMockAudioPort(): AudioSfxPort & {
  play: ReturnType<typeof vi.fn<(event: ChessSoundEvent) => void>>;
  setEnabled: ReturnType<typeof vi.fn<(enabled: boolean) => void>>;
} {
  let enabled = true;
  return {
    play: vi.fn<(event: ChessSoundEvent) => void>(),
    setEnabled: vi.fn<(next: boolean) => void>((next: boolean) => {
      enabled = next;
    }),
    isEnabled: vi.fn(() => enabled),
  };
}

function getSquareElement(container: HTMLElement, square: string): HTMLElement {
  const el = container.querySelector<HTMLElement>(`[data-square="${square}"]`);
  if (!el) {
    throw new Error(`Casa "${square}" não encontrada no tabuleiro.`);
  }
  return el;
}

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.colorblind;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('BoardWorkbench (Fase 1 — Bancada Interativa)', () => {
  it('renderiza os 5 presets pedagógicos, cabeçalho com Pipo e link para /design-system, e registra lances na lista algébrica', async () => {
    const user = userEvent.setup();
    const audioPort = createMockAudioPort();

    const { container } = render(
      <BoardPreferencesProvider>
        <BoardWorkbench audioPort={audioPort} />
      </BoardPreferencesProvider>
    );

    expect(PRESET_POSITIONS).toHaveLength(5);

    // Todos os 5 presets pedagógicos presentes
    expect(screen.getByRole('button', { name: /Posição Inicial/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: /Mate do Pastor \(f7\)/i })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(screen.getByRole('button', { name: /Subpromoção Tática/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /En Passant/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Afogamento/i })).toBeInTheDocument();

    // Marca AzureChess, tutor Pipo, selo de turno e link para /design-system
    expect(screen.getByText('AzureChess')).toBeInTheDocument();
    expect(screen.getByText(/Pipo, o Escudeiro/i)).toBeInTheDocument();
    expect(screen.getByText(/Vez das Brancas/i)).toBeInTheDocument();

    const designSystemLink = screen.getByRole('link', { name: /Design System/i });
    expect(designSystemLink).toHaveAttribute('href', '/design-system');

    // Executa 1. e4 no tabuleiro e confere histórico algébrico + turno
    await user.click(getSquareElement(container, 'e2'));
    await user.click(getSquareElement(container, 'e4'));

    expect(audioPort.play).toHaveBeenCalledWith('move');
    expect(screen.getByText(/Vez das Pretas/i)).toBeInTheDocument();

    const moveList = screen.getByTestId('workbench-move-list');
    expect(moveList).toHaveTextContent('1.');
    expect(moveList).toHaveTextContent('e4');
  });

  it('selecionar o preset "Mate do Pastor (f7)" atualiza o tabuleiro, exibe o prompt do Pipo e desenha as setas verdes c4->f7 e h5->f7', async () => {
    const user = userEvent.setup();
    const audioPort = createMockAudioPort();

    const { container } = render(
      <BoardPreferencesProvider>
        <BoardWorkbench audioPort={audioPort} />
      </BoardPreferencesProvider>
    );

    const matePresetButton = screen.getByRole('button', { name: /Mate do Pastor \(f7\)/i });
    await user.click(matePresetButton);

    expect(matePresetButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Posição Inicial/i })).toHaveAttribute(
      'aria-pressed',
      'false'
    );

    // Balão do tutor Pipo com o prompt canônico de ex_tactic_mate_f7_001.json
    expect(screen.getByText(/Pipo, o Escudeiro/i)).toBeInTheDocument();
    expect(
      screen.getByText(/As Pretas deixaram o ponto f7 desprotegido\. Encontre o xeque-mate em 1!/i)
    ).toBeInTheDocument();

    // Setas táticas verdes ('good') em c4->f7 e h5->f7
    const overlay = screen.getByTestId('board-arrows-overlay');
    const bishopArrow = overlay.querySelector('[data-arrow-from="c4"][data-arrow-to="f7"]');
    const queenArrow = overlay.querySelector('[data-arrow-from="h5"][data-arrow-to="f7"]');

    expect(bishopArrow).toBeInTheDocument();
    expect(bishopArrow).toHaveAttribute('data-arrow-role', 'good');
    expect(bishopArrow).toHaveAttribute('stroke', '#58CC02');

    expect(queenArrow).toBeInTheDocument();
    expect(queenArrow).toHaveAttribute('data-arrow-role', 'good');
    expect(queenArrow).toHaveAttribute('stroke', '#58CC02');

    // Peças de Mate do Pastor posicionadas no tabuleiro (Dama branca em h5 e Bispo branco em c4)
    await waitFor(() => {
      expect(container.querySelector('[data-square="h5"] [data-piece="wQ"]')).toBeInTheDocument();
      expect(container.querySelector('[data-square="c4"] [data-piece="wB"]')).toBeInTheDocument();
    });

    // Jogar Qxf7# atualiza o selo para Xeque-mate
    await user.click(getSquareElement(container, 'h5'));
    await user.click(getSquareElement(container, 'f7'));
    expect(screen.getByTestId('workbench-status-badge')).toHaveTextContent(/Xeque-mate/i);
  });

  it('colar um FEN inválido exibe alerta amigável em pt-BR (role="alert") sem apagar a posição atual do tabuleiro', async () => {
    const user = userEvent.setup();

    const { container } = render(
      <BoardPreferencesProvider>
        <BoardWorkbench />
      </BoardPreferencesProvider>
    );

    // Carrega o preset Mate do Pastor (f7) como posição válida ativa
    await user.click(screen.getByRole('button', { name: /Mate do Pastor \(f7\)/i }));
    await waitFor(() => {
      expect(container.querySelector('[data-square="h5"] [data-piece="wQ"]')).toBeInTheDocument();
    });

    const fenInput = screen.getByLabelText(/FEN/i);
    await user.clear(fenInput);
    await user.paste('fen-invalido-sem-reis-123');
    await user.click(screen.getByRole('button', { name: /Carregar FEN/i }));

    // Alerta amigável em PT-BR exibido
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/FEN inválido/i);

    // A posição atual no tabuleiro NÃO foi apagada (Dama em h5, Bispo em c4 e setas continuam intactos)
    expect(container.querySelector('[data-square="h5"] [data-piece="wQ"]')).toBeInTheDocument();
    expect(container.querySelector('[data-square="c4"] [data-piece="wB"]')).toBeInTheDocument();
    expect(
      screen
        .getByTestId('board-arrows-overlay')
        .querySelector('[data-arrow-from="h5"][data-arrow-to="f7"]')
    ).toBeInTheDocument();

    // Carregar um FEN válido em seguida limpa o alerta e atualiza a posição (Rei preto em xeque em e8)
    await user.clear(fenInput);
    await user.paste('4k3/4Q3/8/8/8/8/8/4K3 b - - 0 1');
    await user.click(screen.getByRole('button', { name: /Carregar FEN/i }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByTestId('workbench-status-badge')).toHaveTextContent(/Xeque/i);
  });

  it('alternar Coordenadas, Modo Daltonismo, Inverter Tabuleiro, Tema, Entrada e Som reflete imediatamente na UI', async () => {
    const user = userEvent.setup();
    const audioPort = createMockAudioPort();

    const { container } = render(
      <BoardPreferencesProvider>
        <BoardWorkbench audioPort={audioPort} />
      </BoardPreferencesProvider>
    );

    // Seleciona Mate do Pastor para inspecionar setas durante daltonismo e inversão do tabuleiro
    await user.click(screen.getByRole('button', { name: /Mate do Pastor \(f7\)/i }));
    await waitFor(() => {
      expect(container.querySelector('[data-square="h5"] [data-piece="wQ"]')).toBeInTheDocument();
    });

    const boardShell = screen.getByTestId('interactive-chessboard');
    const overlay = screen.getByTestId('board-arrows-overlay');

    // 1. Coordenadas: inicialmente visíveis em a1, somem ao desativar
    const coordsToggle = screen.getByRole('button', { name: /^Coordenadas$/i });
    expect(coordsToggle).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('[data-square="a1"]')?.textContent).toContain('a');

    await user.click(coordsToggle);
    expect(coordsToggle).toHaveAttribute('aria-pressed', 'false');
    expect(container.querySelector('[data-square="a1"]')?.textContent ?? '').not.toContain('a');

    // 2. Modo Daltonismo: atualiza atributo no tabuleiro, no html e muda seta 'good' para azul Okabe-Ito (#1CB0F6)
    const colorblindToggle = screen.getByRole('button', { name: /Modo Daltonismo/i });
    expect(colorblindToggle).toHaveAttribute('aria-pressed', 'false');
    expect(overlay.querySelector('[data-arrow-from="h5"][data-arrow-to="f7"]')).toHaveAttribute(
      'stroke',
      '#58CC02'
    );

    await user.click(colorblindToggle);
    expect(colorblindToggle).toHaveAttribute('aria-pressed', 'true');
    expect(boardShell).toHaveAttribute('data-colorblind', 'true');
    expect(document.documentElement.dataset.colorblind).toBe('true');
    expect(overlay.querySelector('[data-arrow-from="h5"][data-arrow-to="f7"]')).toHaveAttribute(
      'stroke',
      '#1CB0F6'
    );

    // 3. Inverter Tabuleiro: altera data-orientation="black" e recalcula coordenadas da seta SVG
    const whiteArrowPath = overlay
      .querySelector('[data-arrow-from="h5"][data-arrow-to="f7"]')
      ?.getAttribute('d');
    expect(boardShell).toHaveAttribute('data-orientation', 'white');

    await user.click(screen.getByRole('button', { name: /Inverter Tabuleiro/i }));
    expect(boardShell).toHaveAttribute('data-orientation', 'black');
    const blackArrowPath = overlay
      .querySelector('[data-arrow-from="h5"][data-arrow-to="f7"]')
      ?.getAttribute('d');
    expect(blackArrowPath).not.toBe(whiteArrowPath);

    // 4. Tema e Entrada: alternam imediatamente
    const themeToggle = screen.getByRole('button', { name: /Tema/i });
    await user.click(themeToggle);
    expect(document.documentElement.dataset.theme).toBe('dark');

    const clickOnlyButton = screen.getByRole('button', { name: /^Clique$/i });
    await user.click(clickOnlyButton);
    expect(clickOnlyButton).toHaveAttribute('aria-pressed', 'true');

    // 5. Som: desativar atualiza aria-pressed, chama audioPort.setEnabled(false) e silencia lances
    const soundToggle = screen.getByRole('button', { name: /^Som$/i });
    expect(soundToggle).toHaveAttribute('aria-pressed', 'true');

    await user.click(soundToggle);
    expect(soundToggle).toHaveAttribute('aria-pressed', 'false');
    expect(audioPort.setEnabled).toHaveBeenCalledWith(false);
    expect(audioPort.isEnabled()).toBe(false);

    audioPort.play.mockClear();
    await user.click(getSquareElement(container, 'h5'));
    await user.click(getSquareElement(container, 'f7'));
    expect(audioPort.play).not.toHaveBeenCalled();

    // 6. Reiniciar Posição restaura o tabuleiro antes do mate
    await user.click(screen.getByRole('button', { name: /Reiniciar Posição/i }));
    expect(screen.getByTestId('workbench-status-badge')).toHaveTextContent(/Vez das Brancas/i);
  });

  it('valida que todos os 5 presets pedagógicos possuem FEN FIDE válido e balão curto do Pipo', () => {
    expect(PRESET_POSITIONS.map((p) => p.id)).toEqual([
      'initial',
      'mate-f7',
      'underpromotion-knight',
      'en-passant',
      'stalemate-trap',
    ]);

    for (const preset of PRESET_POSITIONS) {
      const loaded = loadChessPosition(preset.fen);
      expect(loaded.ok).toBe(true);
      expect(preset.tutorName).toBe('Pipo, o Escudeiro');
      expect(preset.tutorPrompt.length).toBeGreaterThan(10);
    }
  });
});

describe('DesignSystemPage (/design-system)', () => {
  it('exibe catálogo "Azure Royal & Tactical", 6 variantes de JuicyButton, 6 faixas Elo, tipografia tripla, setas padrão vs Okabe-Ito e link para /', () => {
    const { container } = render(
      <BoardPreferencesProvider>
        <DesignSystemPage />
      </BoardPreferencesProvider>
    );

    expect(screen.getByRole('heading', { name: /Azure Royal & Tactical/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Voltar para a Bancada/i })).toHaveAttribute(
      'href',
      '/'
    );

    // 6 variantes do JuicyButton + estado desabilitado
    for (const variant of ['primary', 'success', 'danger', 'gold', 'outline', 'option']) {
      expect(container.querySelector(`[data-variant="${variant}"]`)).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: /Primário Inativo/i })).toBeDisabled();

    // 6 seções de Elo
    for (const sec of ['1', '2', '3', '4', '5', '6']) {
      expect(container.querySelector(`[data-section="${sec}"]`)).toBeInTheDocument();
    }

    // Tipografia tripla e dupla codificação de setas (padrão #58CC02 vs Okabe-Ito #1CB0F6)
    expect(screen.getByText(/Fredoka \(600, 700\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Nunito \(500, 700, 800\)/i)).toBeInTheDocument();
    expect(screen.getByText(/JetBrains Mono \(500, 700\)/i)).toBeInTheDocument();
    expect(screen.getAllByText('#58CC02').length).toBeGreaterThan(0);
    expect(screen.getAllByText('#1CB0F6').length).toBeGreaterThan(0);
    expect(screen.getAllByText('#E65100').length).toBeGreaterThan(0);
  });
});

describe('BoardWorkbench — semântica e contraste', () => {
  it('expõe exatamente um h1 e não usa text-ac-danger (3:1) em texto', () => {
    render(
      <BoardPreferencesProvider>
        <BoardWorkbench audioPort={createMockAudioPort()} />
      </BoardPreferencesProvider>
    );

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('AzureChess');
    expect(document.querySelector('.text-ac-danger')).toBeNull();
  });
});

import * as React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_START_FEN, type ApplyMoveSuccess, type BoardOrientation } from '@/core';
import type { AudioSfxPort, ChessSoundEvent } from '@/core/ports/audio-port';
import { resolveArrowVisual } from '@/shared/board/arrow-palette';
import { InteractiveChessboard } from '@/shared/board/interactive-chessboard';
import {
  BoardPreferencesProvider,
  useBoardPreferences,
} from '@/shared/design-system/board-preferences-context';

function createMockAudioPort(): AudioSfxPort & {
  play: ReturnType<typeof vi.fn<(event: ChessSoundEvent) => void>>;
} {
  let enabled = true;
  return {
    play: vi.fn<(event: ChessSoundEvent) => void>(),
    setEnabled: vi.fn((next: boolean) => {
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

function PreferencesControls() {
  const { setColorblindMode, setInputMode, setShowCoordinates, setSoundEnabled } =
    useBoardPreferences();
  return (
    <div>
      <button type="button" onClick={() => setColorblindMode(true)}>
        Ativar daltonismo
      </button>
      <button type="button" onClick={() => setSoundEnabled(false)}>
        Silenciar som
      </button>
      <button type="button" onClick={() => setInputMode('drag')}>
        Somente arrastar
      </button>
      <button type="button" onClick={() => setShowCoordinates(false)}>
        Ocultar coordenadas
      </button>
    </div>
  );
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

describe('resolveArrowVisual', () => {
  it('retorna paleta padrão com codificação dupla de strokeDasharray quando colorblindMode=false', () => {
    const good = resolveArrowVisual('good', false);
    const threat = resolveArrowVisual('threat', false);
    const plan = resolveArrowVisual('plan', false);

    expect(good).toMatchObject({
      stroke: '#58CC02',
      dashArray: undefined,
      markerShape: 'solid-triangle',
    });
    expect(good.label.length).toBeGreaterThan(0);

    expect(threat).toMatchObject({
      stroke: '#FF4B4B',
      dashArray: '8 5',
      markerShape: 'hollow-sharp',
    });
    expect(threat.label.length).toBeGreaterThan(0);

    expect(plan).toMatchObject({
      stroke: '#FFC800',
      dashArray: '2 6',
      markerShape: 'diamond-dot',
    });
    expect(plan.label.length).toBeGreaterThan(0);
  });

  it('retorna paleta Okabe-Ito para daltonismo com padrões sólida / tracejada 8 5 / pontilhada 2 6', () => {
    const good = resolveArrowVisual('good', true);
    const threat = resolveArrowVisual('threat', true);
    const plan = resolveArrowVisual('plan', true);

    expect(good).toMatchObject({
      stroke: '#1CB0F6',
      dashArray: undefined,
      markerShape: 'solid-triangle',
    });
    expect(threat).toMatchObject({
      stroke: '#E65100',
      dashArray: '8 5',
      markerShape: 'hollow-sharp',
    });
    expect(plan).toMatchObject({
      stroke: '#FFC800',
      dashArray: '2 6',
      markerShape: 'diamond-dot',
    });
  });
});

describe('InteractiveChessboard', () => {
  it('executa ciclo completo de clique-e-clique (e2 -> limpa e2 -> troca d2 -> move d4) e anuncia em aria-live="polite"', async () => {
    const user = userEvent.setup();
    const audioPort = createMockAudioPort();
    const handleMove = vi.fn<(result: ApplyMoveSuccess) => void>();

    function ControlledBoard() {
      const [fen, setFen] = React.useState(DEFAULT_START_FEN);
      return (
        <BoardPreferencesProvider>
          <InteractiveChessboard
            fen={fen}
            audioPort={audioPort}
            onMove={(result) => {
              handleMove(result);
              setFen(result.fen);
            }}
          />
        </BoardPreferencesProvider>
      );
    }

    const { container } = render(<ControlledBoard />);

    // 1. Clicar em e2 seleciona e2 e destaca destinos legais e3, e4
    await user.click(getSquareElement(container, 'e2'));
    expect(
      container.querySelector('[data-square="e2"] [data-selected="true"]')
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-square="e3"] [data-legal-target="true"]')
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-square="e4"] [data-legal-target="true"]')
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-square="d4"] [data-legal-target="true"]')
    ).not.toBeInTheDocument();

    // 2. Clicar novamente em e2 limpa a seleção e os destaques legais
    await user.click(getSquareElement(container, 'e2'));
    expect(container.querySelector('[data-selected="true"]')).not.toBeInTheDocument();
    expect(container.querySelector('[data-legal-target="true"]')).not.toBeInTheDocument();

    // 3. Selecionar e2 e depois clicar em d2 troca imediatamente para d2 (d3, d4) em 1 clique
    await user.click(getSquareElement(container, 'e2'));
    expect(
      container.querySelector('[data-square="e2"] [data-selected="true"]')
    ).toBeInTheDocument();

    await user.click(getSquareElement(container, 'd2'));
    expect(
      container.querySelector('[data-square="e2"] [data-selected="true"]')
    ).not.toBeInTheDocument();
    expect(
      container.querySelector('[data-square="e3"] [data-legal-target="true"]')
    ).not.toBeInTheDocument();
    expect(
      container.querySelector('[data-square="d2"] [data-selected="true"]')
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-square="d3"] [data-legal-target="true"]')
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-square="d4"] [data-legal-target="true"]')
    ).toBeInTheDocument();

    // 4. Clicar em d4 executa d2d4, invoca onMove, toca som e anuncia em aria-live="polite"
    await user.click(getSquareElement(container, 'd4'));

    expect(handleMove).toHaveBeenCalledTimes(1);
    expect(handleMove).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        uci: 'd2d4',
        san: 'd4',
        from: 'd2',
        to: 'd4',
        sound: 'move',
      })
    );
    expect(audioPort.play).toHaveBeenCalledWith('move');

    const liveRegion = screen.getByRole('status', { name: 'Anúncio do lance' });
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');
    expect(liveRegion.textContent).toMatch(/d4/);
  });

  it('abre diálogo tátil de promoção em e7->e8, suporta cancelar com Escape e executa subpromoção para Cavalo (e7e8n)', async () => {
    const user = userEvent.setup();
    const audioPort = createMockAudioPort();
    const handleMove = vi.fn<(result: ApplyMoveSuccess) => void>();
    const promotionFen = '8/4P2k/8/8/8/8/8/4K3 w - - 0 1';

    const { container } = render(
      <BoardPreferencesProvider>
        <InteractiveChessboard fen={promotionFen} audioPort={audioPort} onMove={handleMove} />
      </BoardPreferencesProvider>
    );

    await user.click(getSquareElement(container, 'e7'));
    expect(
      container.querySelector('[data-square="e8"] [data-legal-target="true"]')
    ).toBeInTheDocument();

    await user.click(getSquareElement(container, 'e8'));

    // Não deve promover silenciosamente para Dama
    expect(handleMove).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog', { name: 'Escolha a peça de promoção' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Dama/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Torre/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Bispo/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cavalo/i })).toBeInTheDocument();

    // Cancelar com Escape fecha sem disparar onMove
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(handleMove).not.toHaveBeenCalled();

    // Abrir novamente e escolher Cavalo (subpromoção)
    await user.click(getSquareElement(container, 'e7'));
    await user.click(getSquareElement(container, 'e8'));
    await user.click(screen.getByRole('button', { name: /Cavalo/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(handleMove).toHaveBeenCalledTimes(1);
    expect(handleMove).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        uci: 'e7e8n',
        from: 'e7',
        to: 'e8',
        promotion: 'n',
        sound: 'promote',
      })
    );
    expect(audioPort.play).toHaveBeenCalledWith('promote');
    expect(screen.getByRole('status', { name: 'Anúncio do lance' }).textContent).toMatch(/Cavalo/i);
  });

  it('renderiza setas SVG táticas com data-arrow-role, stroke-dasharray e orientação white/black sincronizada', async () => {
    const user = userEvent.setup();
    const arrows = [
      { from: 'c4' as const, to: 'f7' as const, role: 'good' as const },
      { from: 'g8' as const, to: 'f6' as const, role: 'threat' as const },
      { from: 'e2' as const, to: 'e4' as const, role: 'plan' as const },
    ];

    function OrientationHarness({ orientation }: { orientation: BoardOrientation }) {
      return (
        <BoardPreferencesProvider>
          <PreferencesControls />
          <InteractiveChessboard
            fen={DEFAULT_START_FEN}
            orientation={orientation}
            arrows={arrows}
          />
        </BoardPreferencesProvider>
      );
    }

    const { rerender } = render(<OrientationHarness orientation="white" />);

    const overlay = screen.getByTestId('board-arrows-overlay');
    expect(overlay).toHaveStyle({ pointerEvents: 'none' });

    const goodArrow = overlay.querySelector('[data-arrow-role="good"]');
    const threatArrow = overlay.querySelector('[data-arrow-role="threat"]');
    const planArrow = overlay.querySelector('[data-arrow-role="plan"]');

    expect(goodArrow).toHaveAttribute('stroke', '#58CC02');
    expect(goodArrow).toHaveAttribute('stroke-dasharray', 'none');

    expect(threatArrow).toHaveAttribute('stroke', '#FF4B4B');
    expect(threatArrow).toHaveAttribute('stroke-dasharray', '8 5');

    expect(planArrow).toHaveAttribute('stroke', '#FFC800');
    expect(planArrow).toHaveAttribute('stroke-dasharray', '2 6');

    const whitePlanPath = planArrow?.getAttribute('d');
    expect(whitePlanPath).toBeTruthy();

    // Ativar modo daltonismo atualiza as cores para Okabe-Ito preservando padrões de traço
    await user.click(screen.getByRole('button', { name: 'Ativar daltonismo' }));
    expect(overlay.querySelector('[data-arrow-role="good"]')).toHaveAttribute('stroke', '#1CB0F6');
    expect(overlay.querySelector('[data-arrow-role="good"]')).toHaveAttribute(
      'stroke-dasharray',
      'none'
    );
    expect(overlay.querySelector('[data-arrow-role="threat"]')).toHaveAttribute(
      'stroke',
      '#E65100'
    );
    expect(overlay.querySelector('[data-arrow-role="threat"]')).toHaveAttribute(
      'stroke-dasharray',
      '8 5'
    );
    expect(overlay.querySelector('[data-arrow-role="plan"]')).toHaveAttribute('stroke', '#FFC800');
    expect(overlay.querySelector('[data-arrow-role="plan"]')).toHaveAttribute(
      'stroke-dasharray',
      '2 6'
    );

    // Inverter orientação para black recalcula coordenadas da seta SVG
    rerender(<OrientationHarness orientation="black" />);
    const blackPlanPath = screen
      .getByTestId('board-arrows-overlay')
      .querySelector('[data-arrow-role="plan"]')
      ?.getAttribute('d');
    expect(blackPlanPath).toBeTruthy();
    expect(blackPlanPath).not.toBe(whitePlanPath);
  });

  it('respeita inputMode, soundEnabled, showCoordinates, interactive=false, lastMove, xeque e touch-action: none', async () => {
    const user = userEvent.setup();
    const audioPort = createMockAudioPort();
    const handleMove = vi.fn();

    const checkFen = '4k3/4Q3/8/8/8/8/8/4K3 b - - 0 1';

    const { container, rerender } = render(
      <BoardPreferencesProvider>
        <PreferencesControls />
        <InteractiveChessboard
          fen={checkFen}
          lastMove={{ from: 'd6', to: 'e7' }}
          audioPort={audioPort}
          onMove={handleMove}
        />
      </BoardPreferencesProvider>
    );

    // Container raiz possui touch-action: none e aspect-square
    const boardShell = screen.getByTestId('interactive-chessboard');
    expect(boardShell).toHaveStyle({ touchAction: 'none' });
    expect(boardShell).toHaveClass('aspect-square');

    // Último lance e rei em xeque destacados
    expect(
      container.querySelector('[data-square="d6"] [data-last-move="true"]')
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-square="e7"] [data-last-move="true"]')
    ).toBeInTheDocument();
    expect(container.querySelector('[data-square="e8"] [data-check="true"]')).toBeInTheDocument();

    // Silenciar som impede reprodução de áudio no lance
    rerender(
      <BoardPreferencesProvider>
        <PreferencesControls />
        <InteractiveChessboard fen={DEFAULT_START_FEN} audioPort={audioPort} onMove={handleMove} />
      </BoardPreferencesProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Silenciar som' }));
    await user.click(getSquareElement(container, 'e2'));
    await user.click(getSquareElement(container, 'e4'));
    expect(handleMove).toHaveBeenCalledTimes(1);
    expect(audioPort.play).not.toHaveBeenCalled();

    // Modo somente arrastar bloqueia seleção por clique
    await user.click(screen.getByRole('button', { name: 'Somente arrastar' }));
    fireEvent.click(getSquareElement(container, 'd2'));
    expect(container.querySelector('[data-selected="true"]')).not.toBeInTheDocument();

    // Ocultar coordenadas remove notação alfabética/numérica do tabuleiro
    expect(container.querySelector('[data-square="a1"]')?.textContent).toContain('a');
    await user.click(screen.getByRole('button', { name: 'Ocultar coordenadas' }));
    expect(container.querySelector('[data-square="a1"]')?.textContent ?? '').not.toContain('a');

    // interactive=false bloqueia qualquer seleção
    rerender(
      <BoardPreferencesProvider>
        <InteractiveChessboard
          fen={DEFAULT_START_FEN}
          interactive={false}
          audioPort={audioPort}
          onMove={handleMove}
        />
      </BoardPreferencesProvider>
    );
    await user.click(getSquareElement(container, 'e2'));
    expect(container.querySelector('[data-selected="true"]')).not.toBeInTheDocument();
  });

  it('anuncia xeque-mate em pt-BR, destaca hints e exibe alerta seguro para FEN inválido', async () => {
    const user = userEvent.setup();
    const audioPort = createMockAudioPort();
    const handleMove = vi.fn<(result: ApplyMoveSuccess) => void>();
    const scholarsPreMateFen =
      'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';

    const { container, rerender } = render(
      <BoardPreferencesProvider>
        <InteractiveChessboard
          fen={scholarsPreMateFen}
          highlights={[{ square: 'f7', tone: 'hint' }]}
          audioPort={audioPort}
          onMove={handleMove}
        />
      </BoardPreferencesProvider>
    );

    expect(container.querySelector('[data-square="f7"] [data-hint="true"]')).toBeInTheDocument();

    await user.click(getSquareElement(container, 'h5'));
    await user.click(getSquareElement(container, 'f7'));

    expect(handleMove).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        uci: 'h5f7',
        san: 'Qxf7#',
        sound: 'check',
      })
    );
    expect(audioPort.play).toHaveBeenCalledWith('check');
    expect(screen.getByRole('status', { name: 'Anúncio do lance' }).textContent).toMatch(
      /Xeque-mate/i
    );

    // FEN inválido exibe alerta amigável em PT-BR sem lançar exceção
    rerender(
      <BoardPreferencesProvider>
        <InteractiveChessboard fen="fen-invalido" audioPort={audioPort} onMove={handleMove} />
      </BoardPreferencesProvider>
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/FEN inválido/i);
  });
});

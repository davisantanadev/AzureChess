import * as React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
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
      <button type="button" onClick={() => setInputMode('click')}>
        Somente clique
      </button>
      <button type="button" onClick={() => setInputMode('both')}>
        Modo híbrido
      </button>
      <button type="button" onClick={() => setShowCoordinates(false)}>
        Ocultar coordenadas
      </button>
    </div>
  );
}

function getSquareCenter(square: string): { x: number; y: number } {
  const col = square.charCodeAt(0) - 97;
  const row = 8 - Number(square[1]);
  return {
    x: col * 50 + 25,
    y: row * 50 + 25,
  };
}

function mockSquareBoundingRects(): () => void {
  const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement
  ) {
    const squareNode = this.hasAttribute('data-square')
      ? this
      : this.querySelector<HTMLElement>(':scope > [data-square]');
    const sq = squareNode?.getAttribute('data-square');
    if (sq && /^[a-h][1-8]$/.test(sq)) {
      const col = sq.charCodeAt(0) - 97;
      const row = 8 - Number(sq[1]);
      const left = col * 50;
      const top = row * 50;
      return {
        x: left,
        y: top,
        left,
        top,
        right: left + 50,
        bottom: top + 50,
        width: 50,
        height: 50,
        toJSON: () => ({}),
      } as DOMRect;
    }
    return {
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 400,
      bottom: 400,
      width: 400,
      height: 400,
      toJSON: () => ({}),
    } as DOMRect;
  });

  return () => spy.mockRestore();
}

function getDraggableOnSquare(container: HTMLElement, square: string): HTMLElement {
  const el = container.querySelector<HTMLElement>(
    `[data-square="${square}"] [aria-roledescription="draggable"]`
  );
  if (!el) {
    throw new Error(`Elemento arrastável não encontrado na casa "${square}".`);
  }
  return el;
}

function dragSquareToSquare(container: HTMLElement, from: string, to: string): void {
  const draggable = getDraggableOnSquare(container, from);
  const start = getSquareCenter(from);
  const end = getSquareCenter(to);

  fireEvent.mouseDown(draggable, { button: 0, clientX: start.x, clientY: start.y });
  fireEvent.mouseMove(document, { clientX: end.x, clientY: end.y });
  fireEvent.mouseUp(document, { clientX: end.x, clientY: end.y });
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

  it('ignora peça fantasma durante transição de FEN e limpa seleção/modal ao mudar interactive ou inputMode', async () => {
    const user = userEvent.setup();
    const promotionFen = '8/4P2k/8/8/8/8/8/4K3 w - - 0 1';
    const emptyE2Fen = '8/8/8/8/8/8/8/4K2k w - - 0 1';

    const { container, rerender } = render(
      <BoardPreferencesProvider>
        <PreferencesControls />
        <InteractiveChessboard fen={DEFAULT_START_FEN} />
      </BoardPreferencesProvider>
    );

    // Durante a janela de animação (180ms), react-chessboard ainda mantém o DOM anterior de e2,
    // mas a consulta síncrona ao novo FEN deve impedir seleção da casa já vazia.
    rerender(
      <BoardPreferencesProvider>
        <PreferencesControls />
        <InteractiveChessboard fen={emptyE2Fen} />
      </BoardPreferencesProvider>
    );

    await user.click(getSquareElement(container, 'e2'));
    expect(
      container.querySelector('[data-square="e2"] [data-selected="true"]')
    ).not.toBeInTheDocument();

    // Selecionar e2 e alternar inputMode para 'drag' limpa a seleção imediatamente
    rerender(
      <BoardPreferencesProvider>
        <PreferencesControls />
        <InteractiveChessboard fen={DEFAULT_START_FEN} />
      </BoardPreferencesProvider>
    );
    await user.click(getSquareElement(container, 'e2'));
    expect(
      container.querySelector('[data-square="e2"] [data-selected="true"]')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Somente arrastar' }));
    expect(container.querySelector('[data-selected="true"]')).not.toBeInTheDocument();

    // Restaurar modo híbrido, abrir modal de promoção e passar interactive={false} fecha o diálogo imediatamente
    await user.click(screen.getByRole('button', { name: 'Modo híbrido' }));
    rerender(
      <BoardPreferencesProvider>
        <PreferencesControls />
        <InteractiveChessboard fen={promotionFen} interactive />
      </BoardPreferencesProvider>
    );
    await user.click(getSquareElement(container, 'e7'));
    await user.click(getSquareElement(container, 'e8'));
    expect(screen.getByRole('dialog', { name: 'Escolha a peça de promoção' })).toBeInTheDocument();

    rerender(
      <BoardPreferencesProvider>
        <PreferencesControls />
        <InteractiveChessboard fen={promotionFen} interactive={false} />
      </BoardPreferencesProvider>
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('suporta arrastar-e-soltar (onPieceDrop), respeita handleCanDragPiece, toca som "illegal" e abre promoção ao soltar em e8', async () => {
    const user = userEvent.setup();
    const restoreRects = mockSquareBoundingRects();
    const audioPort = createMockAudioPort();
    const handleMove = vi.fn<(result: ApplyMoveSuccess) => void>();

    try {
      const { container } = render(
        <BoardPreferencesProvider>
          <PreferencesControls />
          <InteractiveChessboard
            fen={DEFAULT_START_FEN}
            audioPort={audioPort}
            onMove={handleMove}
          />
        </BoardPreferencesProvider>
      );

      // Apenas peças do lado da vez (Brancas) podem ser arrastadas
      expect(getDraggableOnSquare(container, 'e2')).toHaveAttribute('aria-disabled', 'false');
      expect(getDraggableOnSquare(container, 'e7')).toHaveAttribute('aria-disabled', 'true');

      // Soltar em casa ilegal (e2 -> e5) toca som 'illegal' e não dispara onMove
      dragSquareToSquare(container, 'e2', 'e5');
      expect(audioPort.play).toHaveBeenCalledWith('illegal');
      expect(handleMove).not.toHaveBeenCalled();

      // Soltar em casa legal (e2 -> e4) executa o lance e toca som 'move'
      dragSquareToSquare(container, 'e2', 'e4');
      expect(handleMove).toHaveBeenCalledTimes(1);
      expect(handleMove).toHaveBeenLastCalledWith(
        expect.objectContaining({
          ok: true,
          uci: 'e2e4',
          sound: 'move',
        })
      );
      expect(audioPort.play).toHaveBeenCalledWith('move');

      // inputMode='click' desabilita arraste via canDragPiece / allowDragging
      await user.click(screen.getByRole('button', { name: 'Somente clique' }));
      expect(getDraggableOnSquare(container, 'e2')).toHaveAttribute('aria-disabled', 'true');

      // Restaurar modo de entrada padrão em novo mount e testar drop de promoção (e7 -> e8)
      cleanup();
      window.localStorage.clear();
      handleMove.mockClear();
      audioPort.play.mockClear();

      const promotionFen = '8/4P2k/8/8/8/8/8/4K3 w - - 0 1';
      const { container: promoContainer, rerender: rerenderPromo } = render(
        <BoardPreferencesProvider>
          <InteractiveChessboard fen={promotionFen} audioPort={audioPort} onMove={handleMove} />
        </BoardPreferencesProvider>
      );

      dragSquareToSquare(promoContainer, 'e7', 'e8');
      expect(handleMove).not.toHaveBeenCalled();
      expect(
        screen.getByRole('dialog', { name: 'Escolha a peça de promoção' })
      ).toBeInTheDocument();

      // Aguardar remoção do bloqueador de click pós-drag de 50ms do @dnd-kit
      await new Promise((resolve) => setTimeout(resolve, 60));

      await user.click(screen.getByRole('button', { name: /Torre/i }));
      expect(handleMove).toHaveBeenCalledWith(
        expect.objectContaining({
          ok: true,
          uci: 'e7e8r',
          promotion: 'r',
          sound: 'promote',
        })
      );
      expect(audioPort.play).toHaveBeenCalledWith('promote');

      // Rerender não-interativo bloqueia arraste
      rerenderPromo(
        <BoardPreferencesProvider>
          <InteractiveChessboard
            fen={promotionFen}
            interactive={false}
            audioPort={audioPort}
            onMove={handleMove}
          />
        </BoardPreferencesProvider>
      );
      expect(getDraggableOnSquare(promoContainer, 'e7')).toHaveAttribute('aria-disabled', 'true');
    } finally {
      restoreRects();
    }
  });

  it('desativa animações (0ms) quando prefers-reduced-motion: reduce está ativo', () => {
    vi.useFakeTimers();
    let matchesReducedMotion = false;
    const listeners = new Set<() => void>();

    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)' ? matchesReducedMotion : false,
      media: query,
      onchange: null,
      addEventListener: (_event: string, listener: () => void) => {
        listeners.add(listener);
      },
      removeEventListener: (_event: string, listener: () => void) => {
        listeners.delete(listener);
      },
      addListener: (listener: () => void) => {
        listeners.add(listener);
      },
      removeListener: (listener: () => void) => {
        listeners.delete(listener);
      },
      dispatchEvent: () => true,
    }));

    try {
      const afterE4Fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
      const afterD5Fen = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';

      const { container, rerender } = render(
        <BoardPreferencesProvider>
          <InteractiveChessboard fen={DEFAULT_START_FEN} />
        </BoardPreferencesProvider>
      );

      // Com prefers-reduced-motion=false, o deslocamento aguarda a animação de 180ms
      rerender(
        <BoardPreferencesProvider>
          <InteractiveChessboard fen={afterE4Fen} />
        </BoardPreferencesProvider>
      );
      expect(
        container.querySelector('[data-square="e4"] [data-piece="wP"]')
      ).not.toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(180);
      });
      expect(container.querySelector('[data-square="e4"] [data-piece="wP"]')).toBeInTheDocument();

      // Ao ativar prefers-reduced-motion: reduce, a posição atualiza imediatamente em 0ms
      act(() => {
        matchesReducedMotion = true;
        for (const listener of listeners) {
          listener();
        }
      });

      rerender(
        <BoardPreferencesProvider>
          <InteractiveChessboard fen={afterD5Fen} />
        </BoardPreferencesProvider>
      );
      expect(container.querySelector('[data-square="d5"] [data-piece="bP"]')).toBeInTheDocument();
    } finally {
      window.matchMedia = originalMatchMedia;
      vi.useRealTimers();
    }
  });
});

describe('InteractiveChessboard — acessibilidade de teclado e foco', () => {
  const promotionFen = '8/4P2k/8/8/8/8/8/4K3 w - - 0 1';

  async function openPromotion(container: HTMLElement, user: ReturnType<typeof userEvent.setup>) {
    await user.click(container.querySelector<HTMLElement>('[data-square-overlay="e7"]')!);
    await user.click(container.querySelector<HTMLElement>('[data-square-overlay="e8"]')!);
    return screen.getByRole('dialog', { name: 'Escolha a peça de promoção' });
  }

  it('prende Tab e Shift+Tab dentro do diálogo de promoção', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <BoardPreferencesProvider>
        <InteractiveChessboard fen={promotionFen} />
      </BoardPreferencesProvider>
    );
    const dialog = await openPromotion(container, user);
    const buttons = Array.from(dialog.querySelectorAll<HTMLElement>('button'));
    const first = buttons[0]!;
    const last = buttons[buttons.length - 1]!;
    expect(first).toHaveFocus();

    last.focus();
    await user.tab();
    expect(first).toHaveFocus();

    await user.tab({ shift: true });
    expect(last).toHaveFocus();

    for (let i = 0; i < 12; i += 1) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
  });

  it('devolve o foco à casa de destino (onde a jogada terminaria) ao fechar a promoção com Escape ou Cancelar', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <BoardPreferencesProvider>
        <InteractiveChessboard fen={promotionFen} />
      </BoardPreferencesProvider>
    );

    await openPromotion(container, user);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(container.querySelector('[data-square-overlay="e8"]')).toHaveFocus();

    await openPromotion(container, user);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(container.querySelector('[data-square-overlay="e8"]')).toHaveFocus();
  });

  it('permite navegar e jogar só pelo teclado em inputMode click com tabIndex móvel e rótulos por casa', async () => {
    const user = userEvent.setup();
    const handleMove = vi.fn<(result: ApplyMoveSuccess) => void>();
    const { container } = render(
      <BoardPreferencesProvider>
        <PreferencesControls />
        <InteractiveChessboard fen={DEFAULT_START_FEN} onMove={handleMove} />
      </BoardPreferencesProvider>
    );
    await user.click(screen.getByRole('button', { name: 'Somente clique' }));

    const tabbable = container.querySelectorAll('[data-square-overlay][tabindex="0"]');
    expect(tabbable).toHaveLength(1);

    const e2 = container.querySelector<HTMLElement>('[data-square-overlay="e2"]')!;
    expect(e2).toHaveAttribute('aria-label', expect.stringMatching(/^e2, peão branco/));
    expect(container.querySelector('[data-square-overlay="e4"]')).toHaveAttribute(
      'aria-label',
      expect.stringMatching(/^e4, vazia/)
    );

    e2.focus();
    await user.keyboard('{ArrowRight}');
    expect(container.querySelector('[data-square-overlay="f2"]')).toHaveFocus();
    expect(container.querySelectorAll('[data-square-overlay][tabindex="0"]')).toHaveLength(1);
    await user.keyboard('{ArrowLeft}{ArrowUp}');
    expect(container.querySelector('[data-square-overlay="e3"]')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(container.querySelector('[data-square-overlay="e2"]')).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(
      container.querySelector('[data-square="e2"] [data-selected="true"]')
    ).toBeInTheDocument();
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(container.querySelector('[data-square-overlay="e4"]')).toHaveFocus();
    await user.keyboard(' ');
    expect(handleMove).toHaveBeenCalledWith(expect.objectContaining({ uci: 'e2e4' }));
  });

  it.each(['click', 'both'] as const)(
    'no modo %s há uma única parada de Tab e nenhum controle interativo aninhado nas casas',
    async (mode) => {
      const user = userEvent.setup();
      const { container } = render(
        <BoardPreferencesProvider>
          <PreferencesControls />
          <InteractiveChessboard fen={DEFAULT_START_FEN} />
        </BoardPreferencesProvider>
      );
      await user.click(
        screen.getByRole('button', { name: mode === 'click' ? 'Somente clique' : 'Modo híbrido' })
      );
      const board = screen.getByTestId('interactive-chessboard');
      expect(board.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
      const nested = Array.from(
        container.querySelectorAll<HTMLElement>(
          '[data-square-overlay] :is(button, [role="button"], [tabindex])'
        )
      ).filter((el) => el.getAttribute('aria-hidden') !== 'true' || el.tabIndex >= 0);
      expect(nested).toHaveLength(0);
      expect(container.querySelectorAll('[data-square-overlay] [data-piece]').length).toBe(32);
    }
  );

  it('no modo drag mantém o comportamento do dnd-kit nas peças', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <BoardPreferencesProvider>
        <PreferencesControls />
        <InteractiveChessboard fen={DEFAULT_START_FEN} />
      </BoardPreferencesProvider>
    );
    await user.click(screen.getByRole('button', { name: 'Somente arrastar' }));
    expect(getDraggableOnSquare(container, 'e2')).toHaveAttribute('tabindex', '0');
    expect(getDraggableOnSquare(container, 'e2')).not.toHaveAttribute('aria-hidden');
  });

  it('não rouba o foco de um controle externo quando o fen muda e fecha a promoção', async () => {
    const user = userEvent.setup();
    function Harness({ fen }: { fen: string }) {
      return (
        <BoardPreferencesProvider>
          <button type="button">Externo</button>
          <InteractiveChessboard fen={fen} />
        </BoardPreferencesProvider>
      );
    }
    const { container, rerender } = render(<Harness fen={promotionFen} />);
    await openPromotion(container, user);
    const external = screen.getByRole('button', { name: 'Externo' });
    external.focus();
    rerender(<Harness fen={DEFAULT_START_FEN} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(external).toHaveFocus();
  });

  it('foca o contêiner do tabuleiro quando a casa de destino não é focável (modo drag)', async () => {
    const user = userEvent.setup();
    const restoreRects = mockSquareBoundingRects();
    try {
      const { container } = render(
        <BoardPreferencesProvider>
          <PreferencesControls />
          <InteractiveChessboard fen={promotionFen} />
        </BoardPreferencesProvider>
      );
      await user.click(screen.getByRole('button', { name: 'Somente arrastar' }));
      dragSquareToSquare(container, 'e7', 'e8');
      screen.getByRole('dialog', { name: 'Escolha a peça de promoção' });
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      const board = screen.getByTestId('interactive-chessboard');
      expect(board).toHaveAttribute('tabindex', '-1');
      expect(board).toHaveFocus();
    } finally {
      restoreRects();
    }
  });

  it('não usa aria-pressed nas casas e as descreve com instrução de teclado em pt-BR', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <BoardPreferencesProvider>
        <InteractiveChessboard fen={DEFAULT_START_FEN} />
      </BoardPreferencesProvider>
    );
    const e2 = container.querySelector<HTMLElement>('[data-square-overlay="e2"]')!;
    expect(e2).not.toHaveAttribute('aria-pressed');
    const describedBy = e2.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    const hint = document.getElementById(describedBy!);
    expect(hint).toHaveTextContent(
      'Use as setas para mover entre as casas e Enter ou Espaço para selecionar.'
    );
    expect(hint).toHaveClass('sr-only');
    await user.click(e2);
    expect(e2).toHaveAttribute('aria-label', expect.stringMatching(/, selecionada$/));
    expect(e2).not.toHaveAttribute('aria-pressed');
  });

  it('reanuncia o mesmo lance repetido após reiniciar a posição', async () => {
    const user = userEvent.setup();
    function Resettable() {
      const [fen, setFen] = React.useState(DEFAULT_START_FEN);
      return (
        <BoardPreferencesProvider>
          <button type="button" onClick={() => setFen(DEFAULT_START_FEN)}>
            Reiniciar
          </button>
          <InteractiveChessboard fen={fen} onMove={(result) => setFen(result.fen)} />
        </BoardPreferencesProvider>
      );
    }
    const { container } = render(<Resettable />);
    const region = screen.getByRole('status', { name: 'Anúncio do lance' });

    await user.click(getSquareElement(container, 'e2'));
    await user.click(getSquareElement(container, 'e4'));
    const firstText = region.textContent;
    const firstNode = region.firstElementChild;
    expect(firstText).toMatch(/e4/);
    expect(firstNode).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Reiniciar' }));
    await user.click(getSquareElement(container, 'e2'));
    await user.click(getSquareElement(container, 'e4'));

    expect(region.textContent).toBe(firstText);
    expect(firstNode!.isConnected).toBe(false);
  });
});

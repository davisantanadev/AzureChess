'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Eye,
  Hash,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  Shield,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  loadChessPosition,
  type ApplyMoveSuccess,
  type BoardOrientation,
  type BoardPositionState,
  type PieceColor,
  type Square,
} from '@/core';
import type { AudioSfxPort } from '@/core/ports/audio-port';
import { InteractiveChessboard } from '@/shared/board/interactive-chessboard';
import {
  useBoardPreferences,
  type BoardInputMode,
} from '@/shared/design-system/board-preferences-context';
import { JuicyButton } from '@/shared/design-system/juicy-button';
import { cn } from '@/shared/lib/cn';
import {
  INITIAL_PRESET_POSITION,
  PRESET_POSITIONS,
  type PresetPosition,
  type PresetPositionId,
} from './preset-positions';

export interface BoardWorkbenchProps {
  audioPort?: AudioSfxPort;
}

interface MoveRecord {
  moveNumber: number;
  color: PieceColor;
  san: string;
  uci: string;
}

interface MovePairRow {
  moveNumber: number;
  white?: string;
  black?: string;
}

const INPUT_MODE_OPTIONS: ReadonlyArray<{ value: BoardInputMode; label: string }> = [
  { value: 'both', label: 'Ambos' },
  { value: 'click', label: 'Clique' },
  { value: 'drag', label: 'Arrastar' },
];

const CUSTOM_FEN_TUTOR_PROMPT =
  'Posição personalizada carregada na bancada! Explore os lances legais por clique ou arraste.';

function extractMoveNumberFromBeforeFen(beforeFen: string): number {
  const parts = beforeFen.trim().split(/\s+/);
  const parsed = Number(parts[5]);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

function buildMovePairRows(history: readonly MoveRecord[]): MovePairRow[] {
  const rows: MovePairRow[] = [];

  for (const record of history) {
    if (record.color === 'w') {
      rows.push({
        moveNumber: record.moveNumber,
        white: record.san,
      });
      continue;
    }

    const lastRow = rows[rows.length - 1];
    if (lastRow && lastRow.moveNumber === record.moveNumber && lastRow.black === undefined) {
      lastRow.black = record.san;
    } else {
      rows.push({
        moveNumber: record.moveNumber,
        white: '…',
        black: record.san,
      });
    }
  }

  return rows;
}

function formatStatusBadge(state: BoardPositionState | null): {
  label: string;
  tone: 'neutral' | 'check' | 'mate' | 'draw';
} {
  if (!state) {
    return { label: 'Posição indisponível', tone: 'neutral' };
  }

  if (state.status === 'checkmate') {
    const winnerLabel = state.winner === 'w' ? 'Vitória das Brancas' : 'Vitória das Pretas';
    return { label: `Xeque-mate · ${winnerLabel}`, tone: 'mate' };
  }

  if (state.status === 'stalemate') {
    return { label: 'Empate por Afogamento', tone: 'draw' };
  }

  if (state.isDraw) {
    return { label: 'Empate técnico', tone: 'draw' };
  }

  const sideLabel = state.turn === 'w' ? 'Vez das Brancas' : 'Vez das Pretas';
  if (state.inCheck) {
    return { label: `Xeque! ${sideLabel}`, tone: 'check' };
  }

  return { label: sideLabel, tone: 'neutral' };
}

/**
 * Bancada interativa de validação da Fase 1: integra presets pedagógicos,
 * carregamento seguro de FEN, preferências de acessibilidade e lista algébrica.
 */
export function BoardWorkbench({ audioPort }: BoardWorkbenchProps): React.JSX.Element {
  const {
    theme,
    showCoordinates,
    colorblindMode,
    soundEnabled,
    inputMode,
    toggleTheme,
    setShowCoordinates,
    setColorblindMode,
    setSoundEnabled,
    setInputMode,
  } = useBoardPreferences();

  const [activePresetId, setActivePresetId] = React.useState<PresetPositionId | null>(
    INITIAL_PRESET_POSITION.id
  );
  const [baseFen, setBaseFen] = React.useState<string>(INITIAL_PRESET_POSITION.fen);
  const [currentFen, setCurrentFen] = React.useState<string>(INITIAL_PRESET_POSITION.fen);
  const [orientation, setOrientation] = React.useState<BoardOrientation>(
    INITIAL_PRESET_POSITION.orientation
  );
  const [fenInput, setFenInput] = React.useState<string>(INITIAL_PRESET_POSITION.fen);
  const [fenError, setFenError] = React.useState<string | null>(null);
  const [moveHistory, setMoveHistory] = React.useState<MoveRecord[]>([]);
  const [lastMove, setLastMove] = React.useState<{ from: Square; to: Square } | null>(null);

  React.useEffect(() => {
    audioPort?.setEnabled(soundEnabled);
  }, [audioPort, soundEnabled]);

  const activePreset = React.useMemo<PresetPosition | null>(
    () => PRESET_POSITIONS.find((preset) => preset.id === activePresetId) ?? null,
    [activePresetId]
  );

  const loadedPosition = React.useMemo(() => loadChessPosition(currentFen), [currentFen]);
  const positionState = loadedPosition.ok ? loadedPosition.state : null;
  const statusBadge = React.useMemo(() => formatStatusBadge(positionState), [positionState]);
  const moveRows = React.useMemo(() => buildMovePairRows(moveHistory), [moveHistory]);

  const showPresetAnnotations = activePreset !== null && moveHistory.length === 0;
  const boardArrows = showPresetAnnotations ? activePreset.arrows : [];
  const boardHighlights = showPresetAnnotations ? (activePreset.highlights ?? []) : [];

  const tutorName = activePreset?.tutorName ?? 'Pipo, o Escudeiro';
  const tutorPrompt = activePreset?.tutorPrompt ?? CUSTOM_FEN_TUTOR_PROMPT;

  const handleSelectPreset = (preset: PresetPosition) => {
    setActivePresetId(preset.id);
    setBaseFen(preset.fen);
    setCurrentFen(preset.fen);
    setOrientation(preset.orientation);
    setFenInput(preset.fen);
    setFenError(null);
    setMoveHistory([]);
    setLastMove(null);
  };

  const handleBoardMove = React.useCallback((result: ApplyMoveSuccess) => {
    const moveNumber = extractMoveNumberFromBeforeFen(result.previousFen);
    setCurrentFen(result.fen);
    setFenInput(result.fen);
    setFenError(null);
    setLastMove({ from: result.from, to: result.to });
    setMoveHistory((prev) => [
      ...prev,
      {
        moveNumber,
        color: result.color,
        san: result.san,
        uci: result.uci,
      },
    ]);
  }, []);

  const handleLoadFenSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = loadChessPosition(fenInput);
    if (!result.ok) {
      setFenError(`${result.message} A posição atual no tabuleiro foi mantida.`);
      return;
    }

    setFenError(null);
    setActivePresetId(null);
    setBaseFen(result.state.fen);
    setCurrentFen(result.state.fen);
    setFenInput(result.state.fen);
    setMoveHistory([]);
    setLastMove(null);
  };

  const handleFlipOrientation = () => {
    setOrientation((prev) => (prev === 'white' ? 'black' : 'white'));
  };

  const handleResetPosition = () => {
    setCurrentFen(baseFen);
    setFenInput(baseFen);
    setFenError(null);
    setMoveHistory([]);
    setLastMove(null);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    audioPort?.setEnabled(next);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-ac-bg text-ac-text lg:h-dvh lg:overflow-hidden">
      {/* Barra superior com marca, balão do Pipo, selo de status e link para /design-system */}
      <header className="shrink-0 border-b-2 border-ac-border bg-ac-surface/90 px-3 py-2.5 lg:px-5">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-ac-primary text-white shadow-[0_3px_0_var(--ac-primary-lip)]"
            >
              <Shield className="h-5 w-5" />
            </span>
            <div>
              <h1 className="inline font-display text-xl font-bold tracking-tight text-ac-text">
                AzureChess
              </h1>
              <span className="ml-2 hidden rounded-lg bg-ac-surface-elevated px-2 py-0.5 text-xs font-extrabold text-ac-text-muted sm:inline-block">
                Bancada Fase 1
              </span>
            </div>
          </div>

          {/* Balão compacto do tutor Pipo, o Escudeiro */}
          <div
            data-testid="tutor-speech-bubble"
            className="order-3 flex w-full items-center gap-2.5 rounded-2xl border-2 border-ac-border bg-ac-surface-elevated px-3.5 py-2 lg:order-2 lg:w-auto lg:max-w-xl lg:flex-1"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ac-primary/15 font-display text-sm font-bold text-ac-primary">
              P
            </div>
            <div className="min-w-0 text-left">
              <p className="font-display text-xs font-bold text-ac-primary">{tutorName}</p>
              <p className="text-xs leading-snug font-bold text-ac-text sm:text-sm">
                {tutorPrompt}
              </p>
            </div>
          </div>

          <div className="order-2 flex items-center gap-2.5 lg:order-3">
            <span
              data-testid="workbench-status-badge"
              className={cn(
                'inline-flex items-center rounded-xl border-2 px-3 py-1 font-display text-xs font-bold sm:text-sm',
                statusBadge.tone === 'mate' &&
                  'border-ac-gold bg-ac-gold/20 text-ac-text shadow-[0_2px_0_var(--ac-gold-lip)]',
                statusBadge.tone === 'check' &&
                  'border-ac-danger bg-ac-danger/15 text-ac-danger-text',
                statusBadge.tone === 'draw' &&
                  'border-ac-streak bg-ac-streak/15 text-ac-text-muted',
                statusBadge.tone === 'neutral' &&
                  'border-ac-border bg-ac-surface-elevated text-ac-text'
              )}
            >
              {statusBadge.label}
            </span>

            <Link
              href="/design-system"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border-2 border-ac-border bg-ac-surface-elevated px-3 text-xs font-extrabold text-ac-text shadow-[0_3px_0_var(--ac-border)] transition hover:brightness-103 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-focus-ring)] sm:text-sm"
            >
              <Palette className="h-4 w-4 text-ac-primary" aria-hidden="true" />
              <span>Design System</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Corpo principal sem scroll vertical em 1080p desktop */}
      <main className="mx-auto grid min-h-0 w-full max-w-7xl flex-1 grid-cols-1 gap-4 p-3 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-5 lg:p-4 xl:grid-cols-[minmax(0,1fr)_28rem]">
        {/* Coluna central: Tabuleiro 1:1 + barra rápida */}
        <section
          aria-label="Tabuleiro de xadrez"
          className="flex min-h-0 flex-col items-center justify-center gap-2.5"
        >
          <InteractiveChessboard
            fen={currentFen}
            orientation={orientation}
            arrows={boardArrows}
            highlights={boardHighlights}
            lastMove={lastMove}
            audioPort={audioPort}
            onMove={handleBoardMove}
            className="max-w-[min(100%,calc(100dvh-11.5rem))]"
          />

          <div className="flex w-full max-w-[min(100%,calc(100dvh-11.5rem))] flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <JuicyButton variant="outline" size="sm" onClick={handleFlipOrientation}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Inverter Tabuleiro</span>
              </JuicyButton>
              <JuicyButton variant="outline" size="sm" onClick={handleResetPosition}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reiniciar Posição</span>
              </JuicyButton>
            </div>

            <span className="font-mono-notation max-w-full truncate rounded-lg border border-ac-border bg-ac-surface px-2.5 py-1 text-[11px] font-medium text-ac-text-muted">
              {currentFen}
            </span>
          </div>
        </section>

        {/* Painel lateral de controles, FEN personalizado, preferências e lista de lances */}
        <aside
          aria-label="Controles da bancada"
          className="flex min-h-0 flex-col gap-3 rounded-2xl border-2 border-ac-border bg-ac-surface p-3.5 lg:overflow-y-auto"
        >
          {/* 1. Seletor de Presets Pedagógicos */}
          <section aria-labelledby="presets-heading" className="space-y-2">
            <h2
              id="presets-heading"
              className="font-display text-sm font-bold tracking-wide text-ac-text"
            >
              Posições Pedagógicas
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_POSITIONS.map((preset) => (
                <JuicyButton
                  key={preset.id}
                  variant="option"
                  size="sm"
                  selected={activePresetId === preset.id}
                  onClick={() => handleSelectPreset(preset)}
                  className="px-3 text-xs sm:text-sm"
                >
                  {preset.label}
                </JuicyButton>
              ))}
            </div>
          </section>

          {/* 2. Carregador seguro de FEN */}
          <section
            aria-labelledby="custom-fen-heading"
            className="space-y-2 border-t border-ac-border pt-2.5"
          >
            <h2 id="custom-fen-heading" className="font-display text-sm font-bold text-ac-text">
              Importar Posição
            </h2>
            <form onSubmit={handleLoadFenSubmit} className="space-y-2" noValidate>
              <label
                htmlFor="workbench-fen-input"
                className="block text-xs font-extrabold text-ac-text-muted"
              >
                FEN Personalizado
              </label>
              <div className="flex gap-2">
                <input
                  id="workbench-fen-input"
                  type="text"
                  value={fenInput}
                  onChange={(event) => setFenInput(event.target.value)}
                  placeholder="Cole uma posição FEN válida..."
                  spellCheck={false}
                  autoComplete="off"
                  aria-invalid={fenError !== null}
                  className="font-mono-notation min-w-0 flex-1 rounded-xl border-2 border-ac-border bg-ac-surface-elevated px-3 py-1.5 text-xs font-medium text-ac-text focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-[var(--ac-focus-ring)]"
                />
                <JuicyButton type="submit" variant="primary" size="sm" className="shrink-0">
                  Carregar FEN
                </JuicyButton>
              </div>
            </form>

            {fenError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border-2 border-ac-danger bg-ac-danger/10 px-3 py-2 text-xs font-bold text-ac-danger-text"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{fenError}</span>
              </div>
            ) : null}
          </section>

          {/* 3. Preferências Visuais, Áudio e Modo de Entrada */}
          <section
            aria-labelledby="prefs-heading"
            className="space-y-2 border-t border-ac-border pt-2.5"
          >
            <h2 id="prefs-heading" className="font-display text-sm font-bold text-ac-text">
              Preferências e Acessibilidade
            </h2>

            <div className="grid grid-cols-2 gap-2">
              <JuicyButton
                variant="option"
                size="sm"
                selected={showCoordinates}
                onClick={() => setShowCoordinates(!showCoordinates)}
                className="justify-start px-3 text-xs sm:text-sm"
              >
                <Hash className="h-4 w-4 shrink-0 text-ac-primary" aria-hidden="true" />
                <span>Coordenadas</span>
              </JuicyButton>

              <JuicyButton
                variant="option"
                size="sm"
                selected={colorblindMode}
                onClick={() => setColorblindMode(!colorblindMode)}
                className="justify-start px-3 text-xs sm:text-sm"
              >
                <Eye className="h-4 w-4 shrink-0 text-ac-primary" aria-hidden="true" />
                <span>Modo Daltonismo</span>
              </JuicyButton>

              <JuicyButton
                variant="option"
                size="sm"
                selected={theme === 'dark'}
                onClick={toggleTheme}
                className="justify-start px-3 text-xs sm:text-sm"
              >
                {theme === 'dark' ? (
                  <Moon className="h-4 w-4 shrink-0 text-ac-gold" aria-hidden="true" />
                ) : (
                  <Sun className="h-4 w-4 shrink-0 text-ac-streak" aria-hidden="true" />
                )}
                <span>Tema: {theme === 'dark' ? 'Escuro' : 'Claro'}</span>
              </JuicyButton>

              <JuicyButton
                variant="option"
                size="sm"
                selected={soundEnabled}
                onClick={handleToggleSound}
                className="justify-start px-3 text-xs sm:text-sm"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4 shrink-0 text-ac-primary" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 shrink-0 text-ac-text-muted" aria-hidden="true" />
                )}
                <span>Som</span>
              </JuicyButton>
            </div>

            <div className="pt-1">
              <span className="mb-1.5 block text-xs font-extrabold text-ac-text-muted">
                Entrada do Tabuleiro
              </span>
              <div
                role="group"
                aria-label="Entrada do Tabuleiro"
                className="grid grid-cols-3 gap-2"
              >
                {INPUT_MODE_OPTIONS.map((option) => (
                  <JuicyButton
                    key={option.value}
                    variant="option"
                    size="sm"
                    selected={inputMode === option.value}
                    onClick={() => setInputMode(option.value)}
                    className="px-2 text-xs sm:text-sm"
                  >
                    {option.label}
                  </JuicyButton>
                ))}
              </div>
            </div>
          </section>

          {/* 4. Lista Algébrica de Lances (JetBrains Mono tabular-nums) */}
          <section
            aria-labelledby="moves-heading"
            className="flex min-h-[7rem] flex-1 flex-col border-t border-ac-border pt-2.5"
          >
            <div className="mb-1.5 flex items-center justify-between">
              <h2 id="moves-heading" className="font-display text-sm font-bold text-ac-text">
                Lances (SAN)
              </h2>
              <span className="font-mono-notation text-xs font-bold text-ac-text-muted">
                {moveHistory.length} {moveHistory.length === 1 ? 'lance' : 'lances'}
              </span>
            </div>

            <div
              data-testid="workbench-move-list"
              className="font-mono-notation flex-1 overflow-y-auto rounded-xl border border-ac-border bg-ac-surface-elevated p-2.5 text-xs tabular-nums"
            >
              {moveRows.length === 0 ? (
                <p className="font-sans text-xs font-semibold text-ac-text-muted">
                  Nenhum lance executado ainda nesta posição.
                </p>
              ) : (
                <ol className="space-y-1">
                  {moveRows.map((row) => (
                    <li
                      key={`${row.moveNumber}-${row.white ?? ''}-${row.black ?? ''}`}
                      className="grid grid-cols-[2.5rem_1fr_1fr] items-center gap-2 rounded-lg px-2 py-0.5 odd:bg-ac-surface/65"
                    >
                      <span className="font-bold text-ac-text-muted">{row.moveNumber}.</span>
                      <span className="font-bold text-ac-text">{row.white ?? ''}</span>
                      <span className="font-bold text-ac-text">{row.black ?? ''}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        </aside>
      </main>
    </div>
  );
}

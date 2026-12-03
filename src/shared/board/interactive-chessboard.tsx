'use client';

import * as React from 'react';
import {
  Chessboard,
  defaultPieces,
  type ChessboardOptions,
  type PieceDropHandlerArgs,
  type PieceHandlerArgs,
  type SquareHandlerArgs,
  type SquareRenderer,
} from 'react-chessboard';
import {
  applyChessMove,
  getLegalMovesFromSquare,
  loadChessPosition,
} from '@/core/chess/chess-engine-rules';
import {
  isSquare,
  type ApplyMoveSuccess,
  type BoardArrow,
  type BoardOrientation,
  type LegalDestination,
  type PieceColor,
  type PromotionPiece,
  type Square,
  type SquareHighlight,
} from '@/core/chess/types';
import type { AudioSfxPort } from '@/core/ports/audio-port';
import { resolveArrowVisual, type ArrowVisualSpec } from '@/shared/board/arrow-palette';
import { useBoardPreferences } from '@/shared/design-system/board-preferences-context';
import { JuicyButton } from '@/shared/design-system/juicy-button';
import { cn } from '@/shared/lib/cn';

export interface InteractiveChessboardProps {
  fen: string;
  orientation?: BoardOrientation;
  arrows?: BoardArrow[];
  highlights?: SquareHighlight[];
  lastMove?: { from: Square; to: Square } | null;
  interactive?: boolean;
  audioPort?: AudioSfxPort;
  onMove?: (result: ApplyMoveSuccess) => void;
  className?: string;
}

interface SelectionState {
  fen: string;
  square: Square;
}

interface PendingPromotionState {
  fen: string;
  from: Square;
  to: Square;
}

interface SquareHighlightFlags {
  selected: boolean;
  legal: boolean;
  legalCapture: boolean;
  lastMove: boolean;
  check: boolean;
  hint: boolean;
}

const EMPTY_BOARD_FEN = '8/8/8/8/8/8/8/8';
const SVG_VIEWBOX_SIZE = 100;
const SVG_SQUARE_SIZE = SVG_VIEWBOX_SIZE / 8;
const ARROW_STROKE_WIDTH = 1.85;
const ARROW_START_OFFSET = 2.2;
const ARROW_END_OFFSET = 3.2;

/** Cores das casas e das coordenadas vêm de CSS vars: o tema equipado troca `data-board-theme` no <html>. */
const LIGHT_SQUARE_STYLE: React.CSSProperties = { backgroundColor: 'var(--ac-board-light)' };
const DARK_SQUARE_STYLE: React.CSSProperties = { backgroundColor: 'var(--ac-board-dark)' };
const DROP_SQUARE_STYLE: React.CSSProperties = {
  boxShadow: 'inset 0 0 0 3px rgba(28, 176, 246, 0.78)',
};
const LIGHT_NOTATION_STYLE: React.CSSProperties = {
  color: 'var(--ac-board-coord-on-light)',
  fontFamily: 'var(--font-mono)',
  fontWeight: 700,
  fontSize: '11px',
  lineHeight: 1,
};
const DARK_NOTATION_STYLE: React.CSSProperties = {
  color: 'var(--ac-board-coord-on-dark)',
  fontFamily: 'var(--font-mono)',
  fontWeight: 700,
  fontSize: '11px',
  lineHeight: 1,
};
const KEYBOARD_HINT_TEXT =
  'Use as setas para mover entre as casas e Enter ou Espaço para selecionar.';
const PIECE_WRAPPER_SELECTOR = '[data-square-overlay] [aria-roledescription="draggable"]';
const BOARD_STYLE: React.CSSProperties = {
  width: '100%',
  height: '100%',
};

const PROMOTION_LABELS: Record<PromotionPiece, string> = {
  q: 'Dama',
  r: 'Torre',
  b: 'Bispo',
  n: 'Cavalo',
};

const PROMOTION_CHOICES: ReadonlyArray<{
  piece: PromotionPiece;
  label: string;
  pieceSuffix: 'Q' | 'R' | 'B' | 'N';
}> = [
  { piece: 'q', label: 'Dama', pieceSuffix: 'Q' },
  { piece: 'r', label: 'Torre', pieceSuffix: 'R' },
  { piece: 'b', label: 'Bispo', pieceSuffix: 'B' },
  { piece: 'n', label: 'Cavalo', pieceSuffix: 'N' },
];

function subscribeReducedMotion(listener: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }
  media.addListener(listener);
  return () => media.removeListener(listener);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function usePrefersReducedMotion(): boolean {
  return React.useSyncExternalStore(subscribeReducedMotion, getReducedMotionSnapshot, () => false);
}

function formatMoveAnnouncement(result: ApplyMoveSuccess): string {
  const sideLabel = result.color === 'w' ? 'Brancas' : 'Pretas';
  const promotionText = result.promotion
    ? `, promovendo para ${PROMOTION_LABELS[result.promotion]}`
    : '';
  let statusSuffix = '.';
  if (result.state.status === 'checkmate') {
    statusSuffix = '. Xeque-mate!';
  } else if (result.state.inCheck) {
    statusSuffix = '. Xeque!';
  } else if (result.state.status === 'stalemate') {
    statusSuffix = '. Empate por afogamento.';
  } else if (result.state.isDraw) {
    statusSuffix = '. Empate.';
  }

  return `${sideLabel} jogaram ${result.san} (${result.from} para ${result.to})${promotionText}${statusSuffix}`;
}

function getPieceCharAtSquareFromFen(fen: string, square: Square): string | null {
  const boardPart = fen.trim().split(/\s+/)[0];
  if (!boardPart) return null;
  const ranks = boardPart.split('/');
  if (ranks.length !== 8) return null;

  const targetFile = square.charCodeAt(0) - 97;
  const targetRankFromTop = 8 - Number(square[1]);
  const rankStr = ranks[targetRankFromTop];
  if (!rankStr) return null;

  let file = 0;
  for (const ch of rankStr) {
    const emptyCount = Number(ch);
    if (!Number.isNaN(emptyCount) && emptyCount >= 1 && emptyCount <= 8) {
      if (targetFile >= file && targetFile < file + emptyCount) {
        return null;
      }
      file += emptyCount;
    } else {
      if (file === targetFile) {
        return ch;
      }
      file += 1;
    }
  }
  return null;
}

function getPieceColorAtSquareFromFen(fen: string, square: Square): PieceColor | null {
  const ch = getPieceCharAtSquareFromFen(fen, square);
  if (!ch) return null;
  return ch === ch.toUpperCase() ? 'w' : 'b';
}

const PIECE_NAMES: Record<string, string> = {
  p: 'peão',
  n: 'cavalo',
  b: 'bispo',
  r: 'torre',
  q: 'dama',
  k: 'rei',
};

function describeSquare(fen: string, square: Square, selected: boolean, legal: boolean): string {
  const ch = getPieceCharAtSquareFromFen(fen, square);
  let label: string;
  if (!ch) {
    label = `${square}, vazia`;
  } else {
    const name = PIECE_NAMES[ch.toLowerCase()] ?? 'peça';
    const feminine = name === 'torre' || name === 'dama';
    const white = ch === ch.toUpperCase();
    const color = white ? (feminine ? 'branca' : 'branco') : feminine ? 'preta' : 'preto';
    label = `${square}, ${name} ${color}`;
  }
  if (selected) label += ', selecionada';
  else if (legal) label += ', destino legal';
  return label;
}

function moveSquareByArrow(
  square: Square,
  key: string,
  orientation: BoardOrientation
): Square | null {
  const flip = orientation === 'black' ? -1 : 1;
  let df = 0;
  let dr = 0;
  if (key === 'ArrowRight') df = flip;
  else if (key === 'ArrowLeft') df = -flip;
  else if (key === 'ArrowUp') dr = flip;
  else if (key === 'ArrowDown') dr = -flip;
  else return null;
  const file = square.charCodeAt(0) - 97 + df;
  const rank = Number(square[1]) + dr;
  if (file < 0 || file > 7 || rank < 1 || rank > 8) return square;
  return `${String.fromCharCode(97 + file)}${rank}` as Square;
}

function squareToSvgPoint(square: Square, orientation: BoardOrientation): { x: number; y: number } {
  const fileIndex = square.charCodeAt(0) - 97;
  const rankIndex = Number(square[1]) - 1;
  const col = orientation === 'white' ? fileIndex : 7 - fileIndex;
  const row = orientation === 'white' ? 7 - rankIndex : rankIndex;
  return {
    x: (col + 0.5) * SVG_SQUARE_SIZE,
    y: (row + 0.5) * SVG_SQUARE_SIZE,
  };
}

function buildArrowPathD(from: Square, to: Square, orientation: BoardOrientation): string | null {
  if (from === to) {
    return null;
  }

  const start = squareToSvgPoint(from, orientation);
  const end = squareToSvgPoint(to, orientation);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) {
    return null;
  }

  const fileDiff = Math.abs(from.charCodeAt(0) - to.charCodeAt(0));
  const rankDiff = Math.abs(Number(from[1]) - Number(to[1]));
  const isKnightJump = (fileDiff === 1 && rankDiff === 2) || (fileDiff === 2 && rankDiff === 1);

  if (isKnightJump) {
    const verticalFirst = Math.abs(dx) < Math.abs(dy);
    const origin = verticalFirst
      ? { x: start.x, y: start.y + Math.sign(dy) * ARROW_START_OFFSET }
      : { x: start.x + Math.sign(dx) * ARROW_START_OFFSET, y: start.y };
    const corner = verticalFirst ? { x: start.x, y: end.y } : { x: end.x, y: start.y };
    const legDx = end.x - corner.x;
    const legDy = end.y - corner.y;
    const legLen = Math.hypot(legDx, legDy);
    const tip = {
      x: corner.x + (legDx * (legLen - ARROW_END_OFFSET)) / legLen,
      y: corner.y + (legDy * (legLen - ARROW_END_OFFSET)) / legLen,
    };
    return `M ${origin.x.toFixed(2)} ${origin.y.toFixed(2)} L ${corner.x.toFixed(2)} ${corner.y.toFixed(2)} L ${tip.x.toFixed(2)} ${tip.y.toFixed(2)}`;
  }

  const origin = {
    x: start.x + (dx * ARROW_START_OFFSET) / distance,
    y: start.y + (dy * ARROW_START_OFFSET) / distance,
  };
  const tip = {
    x: start.x + (dx * (distance - ARROW_END_OFFSET)) / distance,
    y: start.y + (dy * (distance - ARROW_END_OFFSET)) / distance,
  };
  return `M ${origin.x.toFixed(2)} ${origin.y.toFixed(2)} L ${tip.x.toFixed(2)} ${tip.y.toFixed(2)}`;
}

function renderArrowMarkerShape(visual: ArrowVisualSpec): React.JSX.Element {
  switch (visual.markerShape) {
    case 'hollow-sharp':
      return (
        <polygon
          points="1 1.5, 8.6 5, 1 8.5"
          fill="#FFFFFF"
          stroke={visual.stroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      );
    case 'diamond-dot':
      return <polygon points="5 1, 9 5, 5 9, 1 5" fill={visual.stroke} />;
    case 'solid-triangle':
    default:
      return <polygon points="0.5 1, 9.2 5, 0.5 9" fill={visual.stroke} />;
  }
}

function buildSquareHighlightStyle(
  flags: SquareHighlightFlags,
  colorblindMode: boolean
): React.CSSProperties {
  const style: React.CSSProperties = {};

  if (flags.lastMove) {
    style.backgroundColor = 'rgba(132, 216, 255, 0.42)';
  }
  if (flags.hint) {
    style.backgroundColor = colorblindMode ? 'rgba(28, 176, 246, 0.34)' : 'rgba(88, 204, 2, 0.34)';
    style.boxShadow = colorblindMode ? 'inset 0 0 0 3px #1CB0F6' : 'inset 0 0 0 3px #58CC02';
  }
  if (flags.selected) {
    style.backgroundColor = 'rgba(255, 200, 0, 0.50)';
  }

  if (flags.check) {
    style.backgroundImage = 'radial-gradient(circle, #FF4B4B 0%, rgba(255, 75, 75, 0) 72%)';
  } else if (flags.legal) {
    style.backgroundImage = flags.legalCapture
      ? 'radial-gradient(circle, transparent 58%, rgba(19, 31, 36, 0.30) 60%, rgba(19, 31, 36, 0.30) 74%, transparent 76%)'
      : 'radial-gradient(circle, rgba(19, 31, 36, 0.28) 20%, transparent 22%)';
  }

  return style;
}

function resolvePrimaryHighlightTone(
  flags: SquareHighlightFlags
): SquareHighlight['tone'] | undefined {
  if (flags.check) return 'check';
  if (flags.selected) return 'selected';
  if (flags.legal) return 'legal';
  if (flags.hint) return 'hint';
  if (flags.lastMove) return 'last-move';
  return undefined;
}

/**
 * Tabuleiro interativo acessível sobre `react-chessboard` v5 com clique-e-clique,
 * arrastar-e-soltar, promoção/subpromoção explícita, setas SVG com dupla codificação
 * para daltonismo e anúncios de lance em região `aria-live="polite"`.
 */
export function InteractiveChessboard({
  fen,
  orientation = 'white',
  arrows = [],
  highlights = [],
  lastMove = null,
  interactive = true,
  audioPort,
  onMove,
  className,
}: InteractiveChessboardProps): React.JSX.Element {
  const rawReactId = React.useId();
  const boardId = React.useMemo(
    () => `ac-board-${rawReactId.replace(/[^a-zA-Z0-9_-]/g, '')}`,
    [rawReactId]
  );

  const { showCoordinates, colorblindMode, soundEnabled, inputMode } = useBoardPreferences();
  const prefersReducedMotion = usePrefersReducedMotion();

  const [selection, setSelection] = React.useState<SelectionState | null>(null);
  const [promotionDraft, setPromotionDraft] = React.useState<PendingPromotionState | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = React.useState<{ id: number; text: string }>({
    id: 0,
    text: '',
  });
  const [focusSquare, setFocusSquare] = React.useState<Square | null>(null);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const dialogRef = React.useRef<HTMLDivElement | null>(null);
  const promotionFromRef = React.useRef<Square | null>(null);
  const promotionToRef = React.useRef<Square | null>(null);
  const firstPromoButtonRef = React.useRef<HTMLButtonElement | null>(null);

  const loadedPosition = React.useMemo(() => loadChessPosition(fen), [fen]);
  const positionState = loadedPosition.ok ? loadedPosition.state : null;
  const boardFen = loadedPosition.ok ? loadedPosition.state.fen : EMPTY_BOARD_FEN;

  const isBoardInteractive = interactive && positionState !== null && !positionState.isGameOver;
  const canClickMove = isBoardInteractive && (inputMode === 'both' || inputMode === 'click');
  const canDragMove = isBoardInteractive && (inputMode === 'both' || inputMode === 'drag');

  const selectedSquare =
    canClickMove && loadedPosition.ok && selection?.fen === fen ? selection.square : null;
  const pendingPromotion =
    isBoardInteractive && loadedPosition.ok && promotionDraft?.fen === fen ? promotionDraft : null;

  const legalMovesFromSelected = React.useMemo(() => {
    const map = new Map<Square, LegalDestination>();
    if (!selectedSquare || !loadedPosition.ok) {
      return map;
    }
    const moves = getLegalMovesFromSquare(fen, selectedSquare);
    for (const move of moves) {
      map.set(move.to, move);
    }
    return map;
  }, [fen, loadedPosition.ok, selectedSquare]);

  const isPromotionOpen = pendingPromotion !== null;
  const promotionFrom = pendingPromotion?.from ?? null;
  const promotionTo = pendingPromotion?.to ?? null;

  React.useEffect(() => {
    if (!isPromotionOpen) {
      return;
    }

    promotionFromRef.current = promotionFrom;
    promotionToRef.current = promotionTo;
    const root = rootRef.current;
    firstPromoButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setPromotionDraft(null);
        return;
      }
      if (event.key !== 'Tab') {
        return;
      }
      const dialog = dialogRef.current;
      if (!dialog) {
        return;
      }
      const focusables = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled])'));
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) {
        return;
      }
      const current = document.activeElement;
      if (!dialog.contains(current)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && current === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (!root?.isConnected) {
        return;
      }
      // Só restaura o foco se ele não foi para um controle externo (ex.: fen mudou por fora).
      const active = document.activeElement;
      if (active && active !== document.body && !root.contains(active)) {
        return;
      }
      const findFocusable = (square: Square | null): HTMLElement | null => {
        const el = square
          ? root.querySelector<HTMLElement>(`[data-square-overlay="${square}"]`)
          : null;
        return el?.hasAttribute('tabindex') ? el : null;
      };
      // Destino é onde a jogada terminaria; se não estiver na ordem de roving, usa a origem.
      const target =
        findFocusable(promotionToRef.current) ?? findFocusable(promotionFromRef.current) ?? root;
      target.focus();
    };
  }, [isPromotionOpen, promotionFrom, promotionTo]);

  // react-chessboard envolve cada peça num Draggable (role=button, tabIndex=0) mesmo sem
  // arraste. Com navegação por casas (roving tabIndex) as peças saem da ordem de Tab e da
  // árvore de acessibilidade; o rótulo da casa já descreve a peça.
  React.useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !canClickMove) {
      return;
    }
    const originals = new Map<HTMLElement, { tabindex: string | null; role: string | null }>();
    const hidePieceWrappers = () => {
      for (const el of root.querySelectorAll<HTMLElement>(PIECE_WRAPPER_SELECTOR)) {
        if (!originals.has(el)) {
          originals.set(el, {
            tabindex: el.getAttribute('tabindex'),
            role: el.getAttribute('role'),
          });
        }
        if (el.getAttribute('tabindex') !== '-1') el.setAttribute('tabindex', '-1');
        if (el.getAttribute('aria-hidden') !== 'true') el.setAttribute('aria-hidden', 'true');
        if (el.hasAttribute('role')) el.removeAttribute('role');
      }
    };
    hidePieceWrappers();
    const observer = new MutationObserver(hidePieceWrappers);
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['tabindex', 'role', 'aria-hidden'],
    });
    return () => {
      observer.disconnect();
      // Devolve ao dnd-kit o controle dos atributos (ex.: ao voltar para o modo 'drag').
      for (const [el, original] of originals) {
        el.removeAttribute('aria-hidden');
        if (original.tabindex === null) el.removeAttribute('tabindex');
        else el.setAttribute('tabindex', original.tabindex);
        if (original.role !== null) el.setAttribute('role', original.role);
      }
    };
  }, [canClickMove]);

  const commitMoveResult = React.useCallback(
    (result: ApplyMoveSuccess) => {
      setSelection(null);
      setPromotionDraft(null);
      if (soundEnabled) {
        audioPort?.play(result.sound);
      }
      setLiveAnnouncement((prev) => ({ id: prev.id + 1, text: formatMoveAnnouncement(result) }));
      onMove?.(result);
    },
    [audioPort, onMove, soundEnabled]
  );

  const handleSquareClick = React.useCallback(
    ({ square }: SquareHandlerArgs) => {
      if (!canClickMove || !positionState || pendingPromotion) {
        return;
      }
      if (!isSquare(square)) {
        return;
      }

      const pieceColor = getPieceColorAtSquareFromFen(boardFen, square);
      const isAlliedPiece = pieceColor === positionState.turn;

      if (selectedSquare === null) {
        if (isAlliedPiece) {
          setSelection({ fen, square });
        }
        return;
      }

      if (square === selectedSquare) {
        setSelection(null);
        return;
      }

      if (legalMovesFromSelected.has(square)) {
        const result = applyChessMove(fen, { from: selectedSquare, to: square });
        if (result.ok) {
          commitMoveResult(result);
          return;
        }
        if (result.code === 'REQUIRES_PROMOTION') {
          setSelection(null);
          setPromotionDraft({ fen, from: selectedSquare, to: square });
          return;
        }
      }

      if (isAlliedPiece) {
        setSelection({ fen, square });
        return;
      }

      setSelection(null);
    },
    [
      boardFen,
      canClickMove,
      commitMoveResult,
      fen,
      legalMovesFromSelected,
      pendingPromotion,
      positionState,
      selectedSquare,
    ]
  );

  const handlePieceDrop = React.useCallback(
    ({ sourceSquare, targetSquare }: PieceDropHandlerArgs): boolean => {
      if (!canDragMove || !positionState || pendingPromotion) {
        return false;
      }
      if (!targetSquare || !isSquare(sourceSquare) || !isSquare(targetSquare)) {
        return false;
      }
      if (sourceSquare === targetSquare) {
        return false;
      }

      const result = applyChessMove(fen, { from: sourceSquare, to: targetSquare });
      if (result.ok) {
        commitMoveResult(result);
        return true;
      }

      if (result.code === 'REQUIRES_PROMOTION') {
        setSelection(null);
        setPromotionDraft({ fen, from: sourceSquare, to: targetSquare });
        return false;
      }

      if (soundEnabled) {
        audioPort?.play('illegal');
      }
      return false;
    },
    [audioPort, canDragMove, commitMoveResult, fen, pendingPromotion, positionState, soundEnabled]
  );

  const handleCanDragPiece = React.useCallback(
    ({ isSparePiece, square }: PieceHandlerArgs): boolean => {
      if (!canDragMove || !positionState || pendingPromotion || isSparePiece) {
        return false;
      }
      if (!square || !isSquare(square)) {
        return false;
      }
      const pieceColor = getPieceColorAtSquareFromFen(boardFen, square);
      return pieceColor === positionState.turn;
    },
    [boardFen, canDragMove, pendingPromotion, positionState]
  );

  const handleSelectPromotion = React.useCallback(
    (promotion: PromotionPiece) => {
      if (!isBoardInteractive || !pendingPromotion) {
        return;
      }
      const result = applyChessMove(pendingPromotion.fen, {
        from: pendingPromotion.from,
        to: pendingPromotion.to,
        promotion,
      });
      if (result.ok) {
        commitMoveResult(result);
      } else {
        setPromotionDraft(null);
      }
    },
    [commitMoveResult, isBoardInteractive, pendingPromotion]
  );

  const tabbableSquare: Square =
    focusSquare ?? selectedSquare ?? (orientation === 'black' ? 'e7' : 'e2');

  const handleSquareKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>, square: Square) => {
      if (event.target !== event.currentTarget) {
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleSquareClick({ piece: null, square });
        return;
      }
      const next = moveSquareByArrow(square, event.key, orientation);
      if (next === null) {
        return;
      }
      event.preventDefault();
      setFocusSquare(next);
      rootRef.current?.querySelector<HTMLElement>(`[data-square-overlay="${next}"]`)?.focus();
    },
    [handleSquareClick, orientation]
  );

  const squareHighlightsMap = React.useMemo(() => {
    const map = new Map<Square, SquareHighlightFlags>();

    const ensureFlags = (sq: Square): SquareHighlightFlags => {
      let existing = map.get(sq);
      if (!existing) {
        existing = {
          selected: false,
          legal: false,
          legalCapture: false,
          lastMove: false,
          check: false,
          hint: false,
        };
        map.set(sq, existing);
      }
      return existing;
    };

    if (lastMove) {
      ensureFlags(lastMove.from).lastMove = true;
      ensureFlags(lastMove.to).lastMove = true;
    }

    for (const item of highlights) {
      const flags = ensureFlags(item.square);
      if (item.tone === 'selected') flags.selected = true;
      else if (item.tone === 'legal') flags.legal = true;
      else if (item.tone === 'last-move') flags.lastMove = true;
      else if (item.tone === 'check') flags.check = true;
      else if (item.tone === 'hint') flags.hint = true;
    }

    if (positionState?.kingInCheckSquare) {
      ensureFlags(positionState.kingInCheckSquare).check = true;
    }

    if (selectedSquare) {
      ensureFlags(selectedSquare).selected = true;
    }

    for (const [targetSquare, dest] of legalMovesFromSelected) {
      const flags = ensureFlags(targetSquare);
      flags.legal = true;
      if (dest.isCapture) {
        flags.legalCapture = true;
      }
    }

    return map;
  }, [highlights, lastMove, legalMovesFromSelected, positionState, selectedSquare]);

  const squareStyles = React.useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};
    for (const [square, flags] of squareHighlightsMap) {
      styles[square] = buildSquareHighlightStyle(flags, colorblindMode);
    }
    return styles;
  }, [colorblindMode, squareHighlightsMap]);

  const squareRenderer = React.useCallback<SquareRenderer>(
    ({ square, children }) => {
      const flags = isSquare(square) ? squareHighlightsMap.get(square) : undefined;
      const primaryTone = flags ? resolvePrimaryHighlightTone(flags) : undefined;
      const inlineHighlightStyle = squareStyles[square];
      const keyboardSquare: Square | null =
        canClickMove && !pendingPromotion && isSquare(square) ? square : null;

      return (
        <div
          data-square-overlay={square}
          {...(keyboardSquare
            ? {
                role: 'button' as const,
                tabIndex: keyboardSquare === tabbableSquare ? 0 : -1,
                'aria-label': describeSquare(
                  boardFen,
                  keyboardSquare,
                  flags?.selected === true,
                  flags?.legal === true
                ),
                'aria-describedby': `${boardId}-kbd-hint`,
                onFocus: () => setFocusSquare(keyboardSquare),
                onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) =>
                  handleSquareKeyDown(event, keyboardSquare),
              }
            : {})}
          data-square-highlight={primaryTone}
          data-selected={flags?.selected ? 'true' : undefined}
          data-legal-target={flags?.legal ? 'true' : undefined}
          data-legal-capture={flags?.legalCapture ? 'true' : undefined}
          data-last-move={flags?.lastMove ? 'true' : undefined}
          data-check={flags?.check ? 'true' : undefined}
          data-hint={flags?.hint ? 'true' : undefined}
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            ...inlineHighlightStyle,
          }}
        >
          {children}
        </div>
      );
    },
    [
      boardFen,
      boardId,
      canClickMove,
      handleSquareKeyDown,
      pendingPromotion,
      squareHighlightsMap,
      squareStyles,
      tabbableSquare,
    ]
  );

  const chessboardOptions = React.useMemo<ChessboardOptions>(
    () => ({
      id: boardId,
      position: boardFen,
      boardOrientation: orientation,
      boardStyle: BOARD_STYLE,
      lightSquareStyle: LIGHT_SQUARE_STYLE,
      darkSquareStyle: DARK_SQUARE_STYLE,
      dropSquareStyle: DROP_SQUARE_STYLE,
      lightSquareNotationStyle: LIGHT_NOTATION_STYLE,
      darkSquareNotationStyle: DARK_NOTATION_STYLE,
      showNotation: showCoordinates,
      animationDurationInMs: prefersReducedMotion ? 0 : 180,
      showAnimations: !prefersReducedMotion,
      allowDragging: canDragMove,
      allowDragOffBoard: false,
      allowDrawingArrows: false,
      arrows: [],
      squareStyles,
      squareRenderer,
      canDragPiece: handleCanDragPiece,
      onSquareClick: handleSquareClick,
      onPieceDrop: handlePieceDrop,
    }),
    [
      boardFen,
      boardId,
      canDragMove,
      handleCanDragPiece,
      handlePieceDrop,
      handleSquareClick,
      orientation,
      prefersReducedMotion,
      showCoordinates,
      squareRenderer,
      squareStyles,
    ]
  );

  const promotingColor: PieceColor = positionState?.turn ?? 'w';

  return (
    <div
      ref={rootRef}
      data-testid="interactive-chessboard"
      data-orientation={orientation}
      data-colorblind={colorblindMode ? 'true' : 'false'}
      tabIndex={-1}
      style={{ touchAction: 'none' }}
      className={cn(
        'relative mx-auto aspect-square w-full max-w-[min(100%,calc(100dvh-11rem))] select-none touch-none',
        className
      )}
    >
      <div className="relative h-full w-full overflow-hidden rounded-2xl border-2 border-ac-border bg-ac-surface shadow-sm">
        <Chessboard options={chessboardOptions} />

        <svg
          data-testid="board-arrows-overlay"
          viewBox={`0 0 ${SVG_VIEWBOX_SIZE} ${SVG_VIEWBOX_SIZE}`}
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 20,
          }}
        >
          <defs>
            {arrows.map((arrow, index) => {
              const visual = resolveArrowVisual(arrow.role, colorblindMode);
              const markerId = `${boardId}-marker-${index}-${arrow.role}-${arrow.from}-${arrow.to}`;
              return (
                <marker
                  key={markerId}
                  id={markerId}
                  viewBox="0 0 10 10"
                  refX="6.5"
                  refY="5"
                  markerWidth="3.2"
                  markerHeight="3.2"
                  orient="auto-start-reverse"
                  markerUnits="strokeWidth"
                >
                  {renderArrowMarkerShape(visual)}
                </marker>
              );
            })}
          </defs>

          {arrows.map((arrow, index) => {
            const pathD = buildArrowPathD(arrow.from, arrow.to, orientation);
            if (!pathD) {
              return null;
            }
            const visual = resolveArrowVisual(arrow.role, colorblindMode);
            const markerId = `${boardId}-marker-${index}-${arrow.role}-${arrow.from}-${arrow.to}`;
            return (
              <path
                key={`${arrow.role}-${arrow.from}-${arrow.to}-${index}`}
                data-arrow-role={arrow.role}
                data-arrow-from={arrow.from}
                data-arrow-to={arrow.to}
                d={pathD}
                fill="none"
                stroke={visual.stroke}
                strokeWidth={ARROW_STROKE_WIDTH}
                strokeDasharray={visual.dashArray ?? 'none'}
                strokeLinecap="butt"
                strokeLinejoin="round"
                opacity={0.88}
                markerEnd={`url(#${markerId})`}
              />
            );
          })}
        </svg>

        {!loadedPosition.ok ? (
          <div
            role="alert"
            className="absolute inset-0 z-30 flex items-center justify-center bg-ac-bg/85 p-4 text-center"
          >
            <p className="rounded-xl border border-ac-danger bg-ac-surface-elevated px-4 py-3 text-sm font-bold text-ac-danger-text">
              {loadedPosition.message}
            </p>
          </div>
        ) : null}

        {pendingPromotion ? (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
            onClick={() => setPromotionDraft(null)}
          >
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="Escolha a peça de promoção"
              className="w-full max-w-xs rounded-2xl border-2 border-ac-border bg-ac-surface-elevated p-4 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <h2 className="text-center font-display text-lg font-bold text-ac-text">
                Escolha a peça de promoção
              </h2>
              <p className="mt-1 text-center text-xs font-semibold text-ac-text-muted">
                {pendingPromotion.from} → {pendingPromotion.to}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {PROMOTION_CHOICES.map((choice, index) => {
                  const pieceKey = `${promotingColor}${choice.pieceSuffix}`;
                  const renderPieceSvg = defaultPieces[pieceKey];
                  return (
                    <JuicyButton
                      key={choice.piece}
                      ref={index === 0 ? firstPromoButtonRef : undefined}
                      variant="option"
                      size="md"
                      className="justify-start gap-2.5 px-3"
                      onClick={() => handleSelectPromotion(choice.piece)}
                    >
                      <span aria-hidden="true" className="inline-flex h-7 w-7 shrink-0">
                        {renderPieceSvg ? renderPieceSvg() : null}
                      </span>
                      <span>{choice.label}</span>
                    </JuicyButton>
                  );
                })}
              </div>

              <div className="mt-3 flex justify-center">
                <JuicyButton variant="outline" size="sm" onClick={() => setPromotionDraft(null)}>
                  Cancelar
                </JuicyButton>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {canClickMove ? (
        <p id={`${boardId}-kbd-hint`} className="sr-only">
          {KEYBOARD_HINT_TEXT}
        </p>
      ) : null}

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        aria-label="Anúncio do lance"
        data-testid="board-move-announcement"
        className="sr-only"
      >
        <span key={liveAnnouncement.id}>{liveAnnouncement.text}</span>
      </div>
    </div>
  );
}

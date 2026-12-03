import * as React from 'react';
import type { BoardThemeId } from '@/contracts';
import { cn } from '@/shared/lib/cn';

const CELLS = Array.from({ length: 16 }, (_, index) => index);

/**
 * Prévia 4x4 das casas no tema. O atributo `data-board-theme` no próprio elemento redefine as
 * CSS vars do tema só dentro dele, então a prévia independe do tema equipado no <html>.
 * Decorativa (`aria-hidden`): o nome do tema na carta é o rótulo acessível.
 */
export function BoardThemePreview({
  themeId,
  className,
}: {
  themeId: BoardThemeId;
  className?: string;
}): React.JSX.Element {
  return (
    <div
      aria-hidden="true"
      data-board-theme={themeId}
      data-testid={`board-preview-${themeId}`}
      className={cn(
        'grid aspect-square w-24 shrink-0 grid-cols-4 overflow-hidden rounded-xl border-2 border-ac-border',
        className
      )}
    >
      {CELLS.map((index) => {
        const isLight = (Math.floor(index / 4) + (index % 4)) % 2 === 0;
        return (
          <span
            key={index}
            data-square={isLight ? 'light' : 'dark'}
            style={{ backgroundColor: isLight ? 'var(--ac-board-light)' : 'var(--ac-board-dark)' }}
          />
        );
      })}
    </div>
  );
}

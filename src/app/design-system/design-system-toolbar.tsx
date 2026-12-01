'use client';

import * as React from 'react';
import { Eye, Moon, Sun } from 'lucide-react';
import { useBoardPreferences } from '@/shared/design-system/board-preferences-context';
import { JuicyButton } from '@/shared/design-system/juicy-button';

export function DesignSystemToolbar(): React.JSX.Element {
  const { theme, colorblindMode, toggleTheme, setColorblindMode } = useBoardPreferences();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <JuicyButton variant="option" size="sm" selected={theme === 'dark'} onClick={toggleTheme}>
        {theme === 'dark' ? (
          <Moon className="h-4 w-4 text-ac-gold" aria-hidden="true" />
        ) : (
          <Sun className="h-4 w-4 text-ac-streak" aria-hidden="true" />
        )}
        <span>Tema: {theme === 'dark' ? 'Escuro' : 'Claro'}</span>
      </JuicyButton>

      <JuicyButton
        variant="option"
        size="sm"
        selected={colorblindMode}
        onClick={() => setColorblindMode(!colorblindMode)}
      >
        <Eye className="h-4 w-4 text-ac-primary" aria-hidden="true" />
        <span>Modo Daltonismo</span>
      </JuicyButton>
    </div>
  );
}

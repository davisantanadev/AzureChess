'use client';

import * as React from 'react';
import { z } from 'zod';
import { PREFERENCES_STORAGE_KEY } from './preferences-bootstrap';

export type ThemeMode = 'light' | 'dark';
export type BoardInputMode = 'both' | 'click' | 'drag';

export interface BoardPreferencesContextValue {
  theme: ThemeMode;
  showCoordinates: boolean;
  colorblindMode: boolean;
  soundEnabled: boolean;
  inputMode: BoardInputMode;
  setTheme(theme: ThemeMode): void;
  toggleTheme(): void;
  setShowCoordinates(v: boolean): void;
  setColorblindMode(v: boolean): void;
  setSoundEnabled(v: boolean): void;
  setInputMode(m: BoardInputMode): void;
}

interface BoardPreferencesState {
  theme: ThemeMode;
  showCoordinates: boolean;
  colorblindMode: boolean;
  soundEnabled: boolean;
  inputMode: BoardInputMode;
}

const ThemeModeSchema = z.enum(['light', 'dark']);
const BoardInputModeSchema = z.enum(['both', 'click', 'drag']);
const StoredPreferencesSchema = z.object({
  theme: ThemeModeSchema.optional(),
  showCoordinates: z.boolean().optional(),
  colorblindMode: z.boolean().optional(),
  soundEnabled: z.boolean().optional(),
  inputMode: BoardInputModeSchema.optional(),
});

const storageListeners = new Set<() => void>();

function getDefaultState(defaultTheme: ThemeMode = 'light'): BoardPreferencesState {
  return {
    theme: defaultTheme,
    showCoordinates: true,
    colorblindMode: false,
    soundEnabled: true,
    inputMode: 'both',
  };
}

function parseStoredPreferences(
  raw: string | null,
  defaultTheme: ThemeMode = 'light'
): BoardPreferencesState {
  const defaults = getDefaultState(defaultTheme);
  if (!raw) {
    return defaults;
  }

  try {
    const json: unknown = JSON.parse(raw);
    const parsed = StoredPreferencesSchema.safeParse(json);
    if (!parsed.success) {
      return defaults;
    }

    return {
      theme: parsed.data.theme ?? defaults.theme,
      showCoordinates: parsed.data.showCoordinates ?? defaults.showCoordinates,
      colorblindMode: parsed.data.colorblindMode ?? defaults.colorblindMode,
      soundEnabled: parsed.data.soundEnabled ?? defaults.soundEnabled,
      inputMode: parsed.data.inputMode ?? defaults.inputMode,
    };
  } catch {
    return defaults;
  }
}

function subscribeToPreferencesStorage(listener: () => void): () => void {
  storageListeners.add(listener);
  if (typeof window === 'undefined') {
    return () => {
      storageListeners.delete(listener);
    };
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === PREFERENCES_STORAGE_KEY) {
      listener();
    }
  };

  window.addEventListener('storage', handleStorage);
  return () => {
    storageListeners.delete(listener);
    window.removeEventListener('storage', handleStorage);
  };
}

function emitStorageChange(): void {
  for (const listener of storageListeners) {
    listener();
  }
}

function readRawPreferences(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writePreferencesToStorage(next: BoardPreferencesState): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(next));
    emitStorageChange();
    return true;
  } catch {
    return false;
  }
}

const noop = () => {};

const FALLBACK_PREFERENCES: BoardPreferencesContextValue = {
  ...getDefaultState('light'),
  setTheme: noop,
  toggleTheme: noop,
  setShowCoordinates: noop,
  setColorblindMode: noop,
  setSoundEnabled: noop,
  setInputMode: noop,
};

const BoardPreferencesContext = React.createContext<BoardPreferencesContextValue | null>(null);

export function BoardPreferencesProvider({
  children,
  defaultTheme = 'light',
}: {
  children: React.ReactNode;
  defaultTheme?: ThemeMode;
}): React.JSX.Element {
  const rawStored = React.useSyncExternalStore(
    subscribeToPreferencesStorage,
    readRawPreferences,
    () => null
  );

  const [memoryFallback, setMemoryFallback] = React.useState<BoardPreferencesState | null>(null);

  const memoryFallbackRef = React.useRef<BoardPreferencesState | null>(null);

  const preferences = React.useMemo(
    () => memoryFallback ?? parseStoredPreferences(rawStored, defaultTheme),
    [memoryFallback, rawStored, defaultTheme]
  );

  React.useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    document.documentElement.dataset.theme = preferences.theme;
    document.documentElement.dataset.colorblind = String(preferences.colorblindMode);
  }, [preferences.theme, preferences.colorblindMode]);

  const updatePreferences = React.useCallback(
    (updater: (prev: BoardPreferencesState) => BoardPreferencesState) => {
      const current =
        memoryFallbackRef.current ?? parseStoredPreferences(readRawPreferences(), defaultTheme);
      const next = updater(current);
      const persisted = writePreferencesToStorage(next);
      const fallback = persisted ? null : next;
      memoryFallbackRef.current = fallback;
      setMemoryFallback(fallback);
    },
    [defaultTheme]
  );

  const setTheme = React.useCallback(
    (theme: ThemeMode) => {
      updatePreferences((prev) => ({ ...prev, theme }));
    },
    [updatePreferences]
  );

  const toggleTheme = React.useCallback(() => {
    updatePreferences((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, [updatePreferences]);

  const setShowCoordinates = React.useCallback(
    (showCoordinates: boolean) => {
      updatePreferences((prev) => ({ ...prev, showCoordinates }));
    },
    [updatePreferences]
  );

  const setColorblindMode = React.useCallback(
    (colorblindMode: boolean) => {
      updatePreferences((prev) => ({ ...prev, colorblindMode }));
    },
    [updatePreferences]
  );

  const setSoundEnabled = React.useCallback(
    (soundEnabled: boolean) => {
      updatePreferences((prev) => ({ ...prev, soundEnabled }));
    },
    [updatePreferences]
  );

  const setInputMode = React.useCallback(
    (inputMode: BoardInputMode) => {
      updatePreferences((prev) => ({ ...prev, inputMode }));
    },
    [updatePreferences]
  );

  const value = React.useMemo<BoardPreferencesContextValue>(
    () => ({
      theme: preferences.theme,
      showCoordinates: preferences.showCoordinates,
      colorblindMode: preferences.colorblindMode,
      soundEnabled: preferences.soundEnabled,
      inputMode: preferences.inputMode,
      setTheme,
      toggleTheme,
      setShowCoordinates,
      setColorblindMode,
      setSoundEnabled,
      setInputMode,
    }),
    [
      preferences,
      setTheme,
      toggleTheme,
      setShowCoordinates,
      setColorblindMode,
      setSoundEnabled,
      setInputMode,
    ]
  );

  return (
    <BoardPreferencesContext.Provider value={value}>{children}</BoardPreferencesContext.Provider>
  );
}

export function useBoardPreferences(): BoardPreferencesContextValue {
  return React.useContext(BoardPreferencesContext) ?? FALLBACK_PREFERENCES;
}

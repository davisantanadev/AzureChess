import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BoardPreferencesProvider,
  useBoardPreferences,
} from '@/shared/design-system/board-preferences-context';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

function Probe() {
  const { theme, setTheme, setSoundEnabled, soundEnabled } = useBoardPreferences();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <span data-testid="sound">{String(soundEnabled)}</span>
      <button onClick={() => setTheme('dark')}>dark</button>
      <button onClick={() => setSoundEnabled(false)}>mute</button>
    </div>
  );
}

describe('BoardPreferencesProvider com falha transitória de localStorage', () => {
  it('preserva a preferência anterior em memória ao encadear mudanças após falha de gravação', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    render(
      <BoardPreferencesProvider>
        <Probe />
      </BoardPreferencesProvider>
    );
    act(() => screen.getByText('dark').click());
    act(() => screen.getByText('mute').click());
    expect(screen.getByTestId('theme').textContent).toBe('dark');
    expect(screen.getByTestId('sound').textContent).toBe('false');
    spy.mockRestore();
  });

  it('não perde a preferência em memória quando o storage volta a funcionar', () => {
    const real = Storage.prototype.setItem;
    let calls = 0;
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      k: string,
      v: string
    ) {
      calls += 1;
      if (calls === 1) throw new Error('transitório');
      real.call(this, k, v);
    });
    render(
      <BoardPreferencesProvider>
        <Probe />
      </BoardPreferencesProvider>
    );
    act(() => screen.getByText('dark').click());
    act(() => screen.getByText('mute').click());
    expect(screen.getByTestId('theme').textContent).toBe('dark');
    expect(screen.getByTestId('sound').textContent).toBe('false');
    spy.mockRestore();
  });
});

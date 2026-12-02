import { createRef } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BoardPreferencesProvider,
  useBoardPreferences,
} from '@/shared/design-system/board-preferences-context';
import {
  JuicyButton,
  type JuicyButtonSize,
  type JuicyButtonVariant,
} from '@/shared/design-system/juicy-button';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const VARIANTS: readonly JuicyButtonVariant[] = [
  'primary',
  'success',
  'danger',
  'gold',
  'outline',
  'option',
];

const SIZES: readonly JuicyButtonSize[] = ['sm', 'md', 'lg'];

function PreferencesHarness() {
  const {
    theme,
    showCoordinates,
    colorblindMode,
    soundEnabled,
    inputMode,
    setTheme,
    toggleTheme,
    setShowCoordinates,
    setColorblindMode,
    setSoundEnabled,
    setInputMode,
  } = useBoardPreferences();

  return (
    <div>
      <output data-testid="prefs-state">
        {JSON.stringify({
          theme,
          showCoordinates,
          colorblindMode,
          soundEnabled,
          inputMode,
        })}
      </output>
      <button type="button" onClick={toggleTheme}>
        Alternar tema
      </button>
      <button type="button" onClick={() => setTheme('dark')}>
        Definir escuro
      </button>
      <button type="button" onClick={() => setColorblindMode(!colorblindMode)}>
        Alternar daltonismo
      </button>
      <button type="button" onClick={() => setShowCoordinates(!showCoordinates)}>
        Alternar coordenadas
      </button>
      <button type="button" onClick={() => setSoundEnabled(!soundEnabled)}>
        Alternar som
      </button>
      <button type="button" onClick={() => setInputMode('click')}>
        Modo clique
      </button>
    </div>
  );
}

describe('JuicyButton', () => {
  it.each(VARIANTS)('renderiza variante acessível "%s" com classe .btn-juicy', (variant) => {
    render(
      <JuicyButton variant={variant} selected={variant === 'option' ? true : undefined}>
        Jogar {variant}
      </JuicyButton>
    );

    const button = screen.getByRole('button', { name: `Jogar ${variant}` });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('btn-juicy');
    expect(button).toHaveAttribute('data-variant', variant);
    expect(button).toHaveAttribute('data-pressed', 'false');

    if (variant === 'option') {
      expect(button).toHaveAttribute('aria-pressed', 'true');
    } else {
      expect(button).not.toHaveAttribute('aria-pressed');
    }
  });

  it('suporta todos os tamanhos, aria-pressed condicional em option e forwardRef', () => {
    const ref = createRef<HTMLButtonElement>();

    const { rerender } = render(
      <>
        {SIZES.map((size) => (
          <JuicyButton key={size} size={size}>
            Tamanho {size}
          </JuicyButton>
        ))}
        <JuicyButton ref={ref} variant="option" selected={false} className="custom-extra">
          Opção B
        </JuicyButton>
      </>
    );

    for (const size of SIZES) {
      expect(screen.getByRole('button', { name: `Tamanho ${size}` })).toHaveAttribute(
        'data-size',
        size
      );
    }

    const optionButton = screen.getByRole('button', { name: 'Opção B' });
    expect(ref.current).toBe(optionButton);
    expect(optionButton).toHaveClass('custom-extra');
    expect(optionButton).toHaveAttribute('aria-pressed', 'false');

    rerender(
      <JuicyButton ref={ref} variant="option">
        Opção B
      </JuicyButton>
    );
    expect(screen.getByRole('button', { name: 'Opção B' })).not.toHaveAttribute('aria-pressed');
  });

  it('ativa data-pressed="true" ao pressionar Space com foco, limpa para "false" no keyUp e dispara onClick', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(<JuicyButton onClick={handleClick}>Confirmar Lance</JuicyButton>);
    const button = screen.getByRole('button', { name: 'Confirmar Lance' });

    button.focus();
    expect(button).toHaveFocus();

    await user.keyboard('{ >}');
    expect(button).toHaveAttribute('data-pressed', 'true');

    await user.keyboard('{/ }');
    expect(button).toHaveAttribute('data-pressed', 'false');
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('ativa data-pressed="true" ao pressionar Enter com foco, limpa para "false" no keyUp e dispara onClick', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(<JuicyButton onClick={handleClick}>Avançar</JuicyButton>);
    const button = screen.getByRole('button', { name: 'Avançar' });

    button.focus();
    expect(button).toHaveFocus();

    await user.keyboard('{Enter>}');
    expect(button).toHaveAttribute('data-pressed', 'true');

    await user.keyboard('{/Enter}');
    expect(button).toHaveAttribute('data-pressed', 'false');
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('limpa data-pressed no pointerUp e onBlur durante pressão de ponteiro', () => {
    render(<JuicyButton>Tátil</JuicyButton>);
    const button = screen.getByRole('button', { name: 'Tátil' });

    fireEvent.pointerDown(button, { button: 0 });
    expect(button).toHaveAttribute('data-pressed', 'true');

    fireEvent.pointerUp(button);
    expect(button).toHaveAttribute('data-pressed', 'false');

    fireEvent.pointerDown(button, { button: 0 });
    expect(button).toHaveAttribute('data-pressed', 'true');

    fireEvent.blur(button);
    expect(button).toHaveAttribute('data-pressed', 'false');
  });

  it('quando disabled, bloqueia onClick e nunca ativa data-pressed', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(
      <JuicyButton disabled onClick={handleClick}>
        Bloqueado
      </JuicyButton>
    );

    const button = screen.getByRole('button', { name: 'Bloqueado' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('data-pressed', 'false');

    await user.click(button);
    fireEvent.pointerDown(button, { button: 0 });
    expect(button).toHaveAttribute('data-pressed', 'false');

    fireEvent.keyDown(button, { key: ' ' });
    expect(button).toHaveAttribute('data-pressed', 'false');

    fireEvent.keyDown(button, { key: 'Enter' });
    expect(button).toHaveAttribute('data-pressed', 'false');

    expect(handleClick).not.toHaveBeenCalled();
  });
});

describe('BoardPreferencesProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.colorblind;
  });

  it('sincroniza data-theme e data-colorblind em document.documentElement e persiste em localStorage', () => {
    render(
      <BoardPreferencesProvider>
        <PreferencesHarness />
      </BoardPreferencesProvider>
    );

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.dataset.colorblind).toBe('false');

    act(() => {
      screen.getByRole('button', { name: 'Alternar tema' }).click();
    });

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(JSON.parse(window.localStorage.getItem('azurechess:preferences') ?? '{}')).toMatchObject(
      {
        theme: 'dark',
        colorblindMode: false,
      }
    );

    act(() => {
      screen.getByRole('button', { name: 'Alternar daltonismo' }).click();
      screen.getByRole('button', { name: 'Alternar coordenadas' }).click();
      screen.getByRole('button', { name: 'Alternar som' }).click();
      screen.getByRole('button', { name: 'Modo clique' }).click();
    });

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.colorblind).toBe('true');

    const stored = JSON.parse(window.localStorage.getItem('azurechess:preferences') ?? '{}');
    expect(stored).toEqual({
      theme: 'dark',
      showCoordinates: false,
      colorblindMode: true,
      soundEnabled: false,
      inputMode: 'click',
    });

    act(() => {
      screen.getByRole('button', { name: 'Alternar tema' }).click();
    });
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('restaura preferências persistidas do localStorage e ignora JSON inválido com segurança', () => {
    window.localStorage.setItem(
      'azurechess:preferences',
      JSON.stringify({
        theme: 'dark',
        showCoordinates: false,
        colorblindMode: true,
        soundEnabled: false,
        inputMode: 'drag',
      })
    );

    const { unmount } = render(
      <BoardPreferencesProvider defaultTheme="light">
        <PreferencesHarness />
      </BoardPreferencesProvider>
    );

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.colorblind).toBe('true');
    expect(JSON.parse(screen.getByTestId('prefs-state').textContent ?? '{}')).toEqual({
      theme: 'dark',
      showCoordinates: false,
      colorblindMode: true,
      soundEnabled: false,
      inputMode: 'drag',
    });

    unmount();

    window.localStorage.setItem('azurechess:preferences', '{invalid-json');
    render(
      <BoardPreferencesProvider defaultTheme="dark">
        <PreferencesHarness />
      </BoardPreferencesProvider>
    );

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.colorblind).toBe('false');
  });

  it('funciona com fallback seguro fora do provider e quando localStorage lança erro', () => {
    render(<PreferencesHarness />);
    expect(JSON.parse(screen.getByTestId('prefs-state').textContent ?? '{}')).toEqual({
      theme: 'light',
      showCoordinates: true,
      colorblindMode: false,
      soundEnabled: true,
      inputMode: 'both',
    });

    cleanup();

    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    try {
      render(
        <BoardPreferencesProvider>
          <PreferencesHarness />
        </BoardPreferencesProvider>
      );

      act(() => {
        screen.getByRole('button', { name: 'Alternar tema' }).click();
        screen.getByRole('button', { name: 'Alternar daltonismo' }).click();
      });

      expect(document.documentElement.dataset.theme).toBe('dark');
      expect(document.documentElement.dataset.colorblind).toBe('true');
    } finally {
      setItemSpy.mockRestore();
    }
  });
});

describe('JuicyButton: disabled durante pressed', () => {
  it('limpa o estado pressed quando disabled passa a true e não reafunda ao reabilitar', () => {
    const { rerender } = render(<JuicyButton>Ok</JuicyButton>);
    const button = screen.getByRole('button');
    fireEvent.pointerDown(button, { button: 0 });
    expect(button).toHaveAttribute('data-pressed', 'true');
    rerender(<JuicyButton disabled>Ok</JuicyButton>);
    rerender(<JuicyButton>Ok</JuicyButton>);
    expect(screen.getByRole('button')).toHaveAttribute('data-pressed', 'false');
  });
});

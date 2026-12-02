'use client';

import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';

export type JuicyButtonVariant = 'primary' | 'success' | 'danger' | 'gold' | 'outline' | 'option';

export type JuicyButtonSize = 'sm' | 'md' | 'lg';

export interface JuicyButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: JuicyButtonVariant;
  size?: JuicyButtonSize;
  selected?: boolean;
}

const juicyButtonVariants = cva('btn-juicy', {
  variants: {
    variant: {
      primary: 'btn-juicy--primary',
      success: 'btn-juicy--success',
      danger: 'btn-juicy--danger',
      gold: 'btn-juicy--gold',
      outline: 'btn-juicy--outline',
      option: 'btn-juicy--option',
    },
    size: {
      sm: 'min-h-[36px] rounded-xl px-3.5 text-sm',
      md: 'min-h-[44px] rounded-2xl px-5 text-base',
      lg: 'min-h-[52px] rounded-2xl px-7 text-lg',
    },
  },
  defaultVariants: {
    variant: 'primary',
    size: 'md',
  },
});

function isActivationKey(key: string): boolean {
  return key === ' ' || key === 'Spacebar' || key === 'Enter';
}

export const JuicyButton = React.forwardRef<HTMLButtonElement, JuicyButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      selected,
      type = 'button',
      disabled = false,
      className,
      onKeyDown,
      onKeyUp,
      onPointerDown,
      onPointerUp,
      onPointerCancel,
      onPointerLeave,
      onBlur,
      onClick,
      'aria-pressed': ariaPressedProp,
      children,
      ...rest
    },
    ref
  ) => {
    const [pressed, setPressed] = React.useState(false);

    React.useEffect(() => {
      if (disabled) {
        setPressed(false);
      }
    }, [disabled]);

    const isPressed = !disabled && pressed;
    const resolvedAriaPressed =
      ariaPressedProp ??
      (variant === 'option' && typeof selected === 'boolean' ? selected : undefined);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(event);
      if (disabled || event.defaultPrevented) {
        return;
      }
      if (isActivationKey(event.key)) {
        setPressed(true);
      }
    };

    const handleKeyUp = (event: React.KeyboardEvent<HTMLButtonElement>) => {
      onKeyUp?.(event);
      if (isActivationKey(event.key)) {
        setPressed(false);
      }
    };

    const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
      onPointerDown?.(event);
      if (disabled || event.defaultPrevented) {
        return;
      }
      if (event.button !== undefined && event.button !== 0) {
        return;
      }
      setPressed(true);
    };

    const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
      onPointerUp?.(event);
      setPressed(false);
    };

    const handlePointerCancel = (event: React.PointerEvent<HTMLButtonElement>) => {
      onPointerCancel?.(event);
      setPressed(false);
    };

    const handlePointerLeave = (event: React.PointerEvent<HTMLButtonElement>) => {
      onPointerLeave?.(event);
      setPressed(false);
    };

    const handleBlur = (event: React.FocusEvent<HTMLButtonElement>) => {
      onBlur?.(event);
      setPressed(false);
    };

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) {
        event.preventDefault();
        return;
      }
      onClick?.(event);
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        data-variant={variant}
        data-size={size}
        data-pressed={isPressed ? 'true' : 'false'}
        data-selected={variant === 'option' && selected ? 'true' : undefined}
        aria-pressed={resolvedAriaPressed}
        className={cn(juicyButtonVariants({ variant, size }), className)}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onPointerLeave={handlePointerLeave}
        onBlur={handleBlur}
        onClick={handleClick}
        {...rest}
      >
        {children}
      </button>
    );
  }
);

JuicyButton.displayName = 'JuicyButton';

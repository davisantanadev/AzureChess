import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export interface TextFieldProps {
  id: string;
  label: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
  hint?: string | undefined;
  inputRef?: React.Ref<HTMLInputElement> | undefined;
  disabled?: boolean | undefined;
}

/** Campo rotulado; erro e dica ligados por `aria-describedby`, `aria-invalid` quando há erro. */
export function TextField({
  id,
  label,
  type,
  autoComplete,
  value,
  onChange,
  error,
  hint,
  inputRef,
  disabled,
}: TextFieldProps): React.JSX.Element {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-display text-sm font-bold">
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...(type === 'email' ? { inputMode: 'email' as const, spellCheck: false } : {})}
        className={cn(
          'min-h-11 w-full rounded-xl border-2 bg-ac-bg px-3 text-base text-ac-text',
          'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-focus-ring)]',
          error ? 'border-ac-danger' : 'border-ac-border'
        )}
      />
      {hint ? (
        <p id={hintId} className="text-sm text-ac-text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm font-bold text-ac-danger-text">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Região de erro geral do formulário: sempre montada (live region), texto só quando há erro. */
export function FormAlert({
  id,
  message,
}: {
  id: string;
  message: string | null;
}): React.JSX.Element {
  return (
    <p id={id} role="alert" className="text-sm font-bold text-ac-danger-text">
      {message ?? ''}
    </p>
  );
}

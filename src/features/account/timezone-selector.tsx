'use client';

import * as React from 'react';
import { JuicyButton } from '@/shared/design-system/juicy-button';
import { cn } from '@/shared/lib/cn';
import type { TimezoneActionResult } from './account-types';
import { buildTimezoneOptions, TIMEZONE_LOCKED_MESSAGE } from './timezones';

export interface TimezoneSelectorProps {
  /** Fuso salvo no perfil (`null` enquanto carrega). */
  currentTimezone: string | null;
  /** Fuso do navegador (`Intl...resolvedOptions().timeZone`), lido no cliente; `null` no SSR. */
  detectedTimezone: string | null;
  onSave: (timezone: string) => Promise<TimezoneActionResult>;
}

function errorMessage(result: Extract<TimezoneActionResult, { ok: false }>): string {
  if (result.code === 'TIMEZONE_LOCKED_TODAY') return TIMEZONE_LOCKED_MESSAGE;
  return result.message?.trim()
    ? result.message
    : 'Não foi possível salvar o fuso agora. Tente novamente.';
}

/** RN05: a ofensiva conta dias no fuso escolhido. Padrão: o fuso salvo; sem ele, o detectado neste aparelho. */
export function TimezoneSelector({
  currentTimezone,
  detectedTimezone,
  onSave,
}: TimezoneSelectorProps): React.JSX.Element {
  const options = buildTimezoneOptions(detectedTimezone, currentTimezone);
  const fallback = currentTimezone ?? detectedTimezone ?? options[0]?.id ?? 'UTC';
  const [choice, setChoice] = React.useState<string | null>(null);
  const selected = choice ?? fallback;
  const [pending, setPending] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ kind: 'ok' | 'error'; text: string } | null>(
    null
  );

  const save = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setFeedback(null);
    let result: TimezoneActionResult;
    try {
      result = await onSave(selected);
    } catch {
      result = { ok: false };
    }
    setPending(false);
    setFeedback(
      result.ok
        ? { kind: 'ok', text: `Fuso salvo: ${result.timezone}.` }
        : { kind: 'error', text: errorMessage(result) }
    );
  };

  const isError = feedback?.kind === 'error';
  return (
    <form
      aria-labelledby="timezone-title"
      onSubmit={(event) => void save(event)}
      className="flex flex-col gap-3 rounded-2xl border-2 border-ac-border bg-ac-surface p-4"
    >
      <h2 id="timezone-title" className="font-display text-xl font-bold">
        Fuso horário da ofensiva
      </h2>
      <p id="timezone-desc" className="text-sm text-ac-text-muted">
        Sua ofensiva vira o dia à meia-noite deste fuso.
        {currentTimezone ? ` Fuso atual: ${currentTimezone}.` : ''}
        {detectedTimezone ? ` Detectado neste aparelho: ${detectedTimezone}.` : ''}
      </p>
      <label htmlFor="timezone-select" className="font-display text-sm font-bold">
        Fuso horário
      </label>
      <select
        id="timezone-select"
        value={selected}
        onChange={(event) => setChoice(event.target.value)}
        aria-describedby={isError ? 'timezone-feedback timezone-desc' : 'timezone-desc'}
        aria-invalid={isError ? true : undefined}
        className="min-h-11 w-full rounded-xl border-2 border-ac-border bg-ac-bg px-3 text-base text-ac-text focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-focus-ring)]"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <p
        id="timezone-feedback"
        role={isError ? 'alert' : 'status'}
        className={cn('text-sm font-bold', isError ? 'text-ac-danger-text' : 'text-ac-text')}
      >
        {feedback?.text ?? ''}
      </p>
      <JuicyButton type="submit" variant="outline" size="md" disabled={pending}>
        {pending ? 'Salvando…' : 'Salvar fuso'}
      </JuicyButton>
    </form>
  );
}

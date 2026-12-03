'use client';

import * as React from 'react';
import { JuicyButton } from '@/shared/design-system/juicy-button';
import type { AuthActionResult, SignInInput } from './account-types';
import { FormAlert, TextField } from './text-field';
import { useAccountForm } from './use-account-form';
import { validateSignIn } from './validation';

const ORDER = ['email', 'password'] as const;

export function SignInForm({
  onSubmit,
}: {
  onSubmit: (input: SignInInput) => Promise<AuthActionResult>;
}): React.JSX.Element {
  const form = useAccountForm({
    initial: { email: '', password: '' },
    order: ORDER,
    validate: validateSignIn,
    submit: (v) => onSubmit({ email: v.email.trim(), password: v.password }),
  });
  return (
    <form
      noValidate
      aria-labelledby="signin-title"
      aria-describedby="signin-desc"
      onSubmit={(event) => void form.onSubmit(event)}
      className="flex flex-col gap-4 rounded-2xl border-2 border-ac-border bg-ac-surface p-4"
    >
      <h2 id="signin-title" className="font-display text-xl font-bold">
        Já tenho conta — Entrar
      </h2>
      <p id="signin-desc" className="text-sm text-ac-text-muted">
        Atenção: ao entrar numa conta que já existe, só a trilha de lições deste aparelho vai junto.
        XP, gemas e ofensiva do convidado não são somados à conta.
      </p>
      <TextField
        id="signin-email"
        label="E-mail"
        type="email"
        autoComplete="email"
        value={form.values.email}
        onChange={form.setField('email')}
        error={form.errors.email}
        inputRef={form.refFor('email')}
      />
      <TextField
        id="signin-password"
        label="Senha"
        type="password"
        autoComplete="current-password"
        value={form.values.password}
        onChange={form.setField('password')}
        error={form.errors.password}
        inputRef={form.refFor('password')}
      />
      <FormAlert id="signin-alert" message={form.formError} />
      <JuicyButton type="submit" variant="outline" size="md" disabled={form.pending}>
        {form.pending ? 'Entrando…' : 'Entrar'}
      </JuicyButton>
    </form>
  );
}

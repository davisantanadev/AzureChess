'use client';

import * as React from 'react';
import { JuicyButton } from '@/shared/design-system/juicy-button';
import type { AuthActionResult, SignUpInput } from './account-types';
import { FormAlert, TextField } from './text-field';
import { useAccountForm } from './use-account-form';
import { NAME_MAX_LENGTH, PASSWORD_MIN_LENGTH, validateSignUp } from './validation';

const ORDER = ['name', 'email', 'password', 'confirmPassword'] as const;

export function SignUpForm({
  onSubmit,
}: {
  onSubmit: (input: SignUpInput) => Promise<AuthActionResult>;
}): React.JSX.Element {
  const form = useAccountForm({
    initial: { name: '', email: '', password: '', confirmPassword: '' },
    order: ORDER,
    validate: validateSignUp,
    submit: (v) => onSubmit({ name: v.name.trim(), email: v.email.trim(), password: v.password }),
  });
  return (
    <form
      noValidate
      aria-labelledby="signup-title"
      aria-describedby="signup-desc"
      onSubmit={(event) => void form.onSubmit(event)}
      className="flex flex-col gap-4 rounded-2xl border-2 border-ac-border bg-ac-surface p-4"
    >
      <h2 id="signup-title" className="font-display text-xl font-bold">
        Criar conta
      </h2>
      <p id="signup-desc" className="text-sm text-ac-text-muted">
        Seu progresso de convidado (XP, gemas, ofensiva e lições) será mantido na nova conta.
      </p>
      <TextField
        id="signup-name"
        label="Nome"
        type="text"
        autoComplete="name"
        hint={`Aparece nas ligas. Até ${NAME_MAX_LENGTH} caracteres.`}
        value={form.values.name}
        onChange={form.setField('name')}
        error={form.errors.name}
        inputRef={form.refFor('name')}
      />
      <TextField
        id="signup-email"
        label="E-mail"
        type="email"
        autoComplete="email"
        value={form.values.email}
        onChange={form.setField('email')}
        error={form.errors.email}
        inputRef={form.refFor('email')}
      />
      <TextField
        id="signup-password"
        label="Senha"
        type="password"
        autoComplete="new-password"
        hint={`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`}
        value={form.values.password}
        onChange={form.setField('password')}
        error={form.errors.password}
        inputRef={form.refFor('password')}
      />
      <TextField
        id="signup-confirm-password"
        label="Confirmar senha"
        type="password"
        autoComplete="new-password"
        value={form.values.confirmPassword}
        onChange={form.setField('confirmPassword')}
        error={form.errors.confirmPassword}
        inputRef={form.refFor('confirmPassword')}
      />
      <FormAlert id="signup-alert" message={form.formError} />
      <JuicyButton type="submit" variant="primary" size="md" disabled={form.pending}>
        {form.pending ? 'Criando conta…' : 'Criar conta'}
      </JuicyButton>
    </form>
  );
}

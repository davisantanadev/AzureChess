import type { AccountFieldName } from './account-types';

export const NAME_MAX_LENGTH = 30;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export type FieldErrors = Partial<Record<AccountFieldName, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(email: string): string | undefined {
  if (email.trim() === '') return 'Informe seu e-mail.';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Informe um e-mail válido, ex.: nome@exemplo.com.';
  return undefined;
}

/** Validação do cadastro no cliente (o servidor valida de novo: nome, e-mail e senha). */
export function validateSignUp(values: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  if (name === '') errors.name = 'Informe um nome.';
  else if (Array.from(name).length > NAME_MAX_LENGTH) {
    errors.name = `O nome deve ter no máximo ${NAME_MAX_LENGTH} caracteres.`;
  }
  const email = validateEmail(values.email);
  if (email) errors.email = email;
  if (values.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  } else if (values.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `A senha pode ter no máximo ${PASSWORD_MAX_LENGTH} caracteres.`;
  }
  if (values.confirmPassword === '') errors.confirmPassword = 'Repita a senha.';
  else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'As senhas não são iguais.';
  }
  return errors;
}

export function validateSignIn(values: { email: string; password: string }): FieldErrors {
  const errors: FieldErrors = {};
  const email = validateEmail(values.email);
  if (email) errors.email = email;
  if (values.password === '') errors.password = 'Informe sua senha.';
  return errors;
}

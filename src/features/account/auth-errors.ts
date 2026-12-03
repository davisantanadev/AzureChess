import type { AuthActionResult, AuthErrorInput } from './account-types';

export const NETWORK_ERROR_MESSAGE =
  'Sem conexão com o servidor. Verifique sua internet: o que você digitou foi mantido.';
export const RATE_LIMIT_MESSAGE = 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.';
const GENERIC_MESSAGE = 'Não foi possível concluir agora. Tente novamente em instantes.';

/**
 * Traduz o erro do Better Auth (código estável, não a mensagem em inglês) para pt-BR e aponta o
 * campo afetado. Credenciais inválidas NUNCA dizem qual dos dois está errado.
 */
export function translateAuthError(
  error: AuthErrorInput
): Extract<AuthActionResult, { ok: false }> {
  if (error.status === 429) return { ok: false, message: RATE_LIMIT_MESSAGE };
  switch (error.code) {
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return {
        ok: false,
        field: 'email',
        message: 'Este e-mail já tem uma conta. Use "Já tenho conta — Entrar".',
      };
    case 'PASSWORD_TOO_SHORT':
      return {
        ok: false,
        field: 'password',
        message: 'A senha precisa ter pelo menos 8 caracteres.',
      };
    case 'PASSWORD_TOO_LONG':
      return {
        ok: false,
        field: 'password',
        message: 'A senha pode ter no máximo 128 caracteres.',
      };
    case 'INVALID_EMAIL':
      return { ok: false, field: 'email', message: 'Informe um e-mail válido.' };
    case 'INVALID_EMAIL_OR_PASSWORD':
    case 'INVALID_PASSWORD':
    case 'USER_NOT_FOUND':
    case 'CREDENTIAL_ACCOUNT_NOT_FOUND':
      return { ok: false, message: 'E-mail ou senha incorretos.' };
    case 'INVALID_DISPLAY_NAME':
      // Mensagem do NOSSO servidor (display-name.ts), já em pt-BR.
      return {
        ok: false,
        field: 'name',
        message: error.message?.trim() ? error.message : 'Nome inválido. Escolha outro nome.',
      };
    default:
      if (error.status === 0 || error.status === undefined || error.status === null) {
        return { ok: false, message: NETWORK_ERROR_MESSAGE };
      }
      return { ok: false, message: GENERIC_MESSAGE };
  }
}

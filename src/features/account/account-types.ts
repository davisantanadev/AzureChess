/** Tipos da fatia `account`: a UI recebe dados e ações por props (sem adapters nem `app/`). */

export type AccountFieldName = 'name' | 'email' | 'password' | 'confirmPassword';

/** Resultado de uma ação de autenticação já traduzido para pt-BR. */
export type AuthActionResult =
  { ok: true } | { ok: false; message: string; field?: AccountFieldName | undefined };

/** Erro cru vindo do cliente de auth (Better Auth: `{ code, status, message }`). */
export interface AuthErrorInput {
  code?: string | null | undefined;
  status?: number | null | undefined;
  message?: string | null | undefined;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export type TimezoneActionResult =
  | { ok: true; timezone: string }
  | { ok: false; code?: string | undefined; message?: string | undefined };

export type AccountSessionView =
  { kind: 'loading' } | { kind: 'guest' } | { kind: 'member'; name: string; email: string };

export interface AccountSummary {
  xpTotal: number;
  streakCount: number;
  completedLessons: number;
}

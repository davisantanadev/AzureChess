import { readSessionUser, type SessionUser } from '@/adapters/auth';
import { getAuth } from './auth';

export type { SessionUser };

/**
 * ÚNICA fonte do `userId` nas APIs (anti-IDOR): deriva o usuário do cookie de sessão assinado,
 * validado pelo Better Auth no servidor. Nenhuma rota deve aceitar `userId` do cliente.
 *
 * `null` => sem sessão válida (sem cookie, adulterado, expirado ou revogado): a rota responde 401.
 * Falhas de infraestrutura propagam (500), para não confundir "banco fora" com "deslogado".
 */
export function getSessionUser(headers: Headers): Promise<SessionUser | null> {
  return readSessionUser(getAuth(), headers);
}

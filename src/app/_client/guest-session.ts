/**
 * Sessão de convidado transparente (Guest-First): se o navegador não tem sessão, cria uma
 * anônima UMA vez. Sem loop: no máximo `maxAttempts` tentativas, só repetindo em 429, com
 * backoff exponencial simples. Lógica pura sobre uma interface mínima do cliente Better Auth.
 */

export interface AuthErrorLike {
  status?: number;
  message?: string;
}

export interface GuestAuthClient {
  getSession(): Promise<{
    data: {
      user?: {
        isAnonymous?: boolean | null;
        name?: string | null;
        email?: string | null;
      } | null;
    } | null;
    error: AuthErrorLike | null;
  }>;
  signIn: {
    anonymous(): Promise<{ data: unknown; error: AuthErrorLike | null }>;
  };
}

export type SessionInfo =
  /** `settled`: o bootstrap desistiu de criar sessão (offline/429), a UI não deve esperar. */
  | { hasSession: false; settled?: boolean }
  | { hasSession: true; isAnonymous: boolean; name: string | null; email?: string };

/** Lê a sessão atual. Falha de rede/servidor propaga (o TanStack Query decide o retry). */
export async function readSessionInfo(auth: GuestAuthClient): Promise<SessionInfo> {
  const { data, error } = await auth.getSession();
  if (error) throw new Error(error.message ?? 'Falha ao ler a sessão.');
  const user = data?.user;
  if (!user) return { hasSession: false };
  const name = user.name?.trim() ? user.name : null;
  const isAnonymous = user.isAnonymous === true;
  // E-mail só de conta (o de convidado é sintético e não deve aparecer na UI).
  const email = !isAnonymous && typeof user.email === 'string' ? user.email : undefined;
  return {
    hasSession: true,
    isAnonymous,
    name,
    ...(email !== undefined ? { email } : {}),
  };
}

export type EnsureGuestSessionResult = 'existing' | 'created' | 'failed';

export interface EnsureGuestSessionOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function ensureGuestSession(
  auth: GuestAuthClient,
  options: EnsureGuestSessionOptions = {}
): Promise<EnsureGuestSessionResult> {
  const maxAttempts = options.maxAttempts ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 1000;
  const sleep = options.sleep ?? defaultSleep;

  let info: SessionInfo;
  try {
    info = await readSessionInfo(auth);
  } catch {
    return 'failed';
  }
  if (info.hasSession) return 'existing';

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let outcome: Awaited<ReturnType<GuestAuthClient['signIn']['anonymous']>>;
    try {
      outcome = await auth.signIn.anonymous();
    } catch {
      return 'failed';
    }
    if (!outcome.error) return 'created';
    if (outcome.error.status !== 429 || attempt === maxAttempts) return 'failed';
    await sleep(baseDelayMs * 2 ** (attempt - 1));
  }
  return 'failed';
}

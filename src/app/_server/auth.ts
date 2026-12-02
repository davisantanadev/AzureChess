import { isIP } from 'node:net';
import type { MemoryDB } from 'better-auth/adapters/memory';
import { createAuth, type AzureAuth, type ClientIpOptions } from '@/adapters/auth';
import { getDatabase } from './db';

/** Segredos curtos são rejeitados em produção (HMAC dos cookies de sessão). */
const MIN_SECRET_LENGTH = 32;

export class AuthConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthConfigError';
  }
}

interface AuthEnv {
  secret: string | undefined;
  baseURL: string | undefined;
  ipAddress: ClientIpOptions | undefined;
}

/** Nome de header HTTP simples (sem espaços, `;`, `:` etc.). */
const HEADER_NAME = /^[A-Za-z0-9-]+$/;

function isIpOrCidr(value: string): boolean {
  const slash = value.indexOf('/');
  if (slash === -1) return isIP(value) !== 0;
  const version = isIP(value.slice(0, slash));
  const prefix = value.slice(slash + 1);
  if (version === 0 || !/^\d{1,3}$/.test(prefix)) return false;
  return Number(prefix) <= (version === 4 ? 32 : 128);
}

function csv(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

/**
 * `AUTH_TRUSTED_IP_HEADER` (um ou mais, por vírgula) e `AUTH_TRUSTED_PROXIES` (IPs/CIDRs, por
 * vírgula). Valores malformados FALHAM em qualquer ambiente (um erro aqui viraria rate limit
 * por um IP forjável ou num balde global, silenciosamente). Ver riscos no `.env.example`.
 */
function readIpEnv(): ClientIpOptions | undefined {
  const headers = csv(process.env.AUTH_TRUSTED_IP_HEADER);
  const proxies = csv(process.env.AUTH_TRUSTED_PROXIES);
  const badHeader = headers.find((h) => !HEADER_NAME.test(h));
  if (badHeader !== undefined) {
    throw new AuthConfigError(
      'AUTH_TRUSTED_IP_HEADER inválido: use nomes de header separados por vírgula.'
    );
  }
  const badProxy = proxies.find((p) => !isIpOrCidr(p));
  if (badProxy !== undefined) {
    throw new AuthConfigError(
      `AUTH_TRUSTED_PROXIES inválido ("${badProxy}"): cada entrada deve ser um IP ou CIDR.`
    );
  }
  if (headers.length === 0 && proxies.length === 0) return undefined;
  return {
    ...(headers.length > 0 ? { headers } : {}),
    ...(proxies.length > 0 ? { trustedProxies: proxies } : {}),
  };
}

/**
 * Lê e valida o ambiente. Em produção (`NODE_ENV=production`) falha FECHADO com erro claro:
 * sem `BETTER_AUTH_SECRET` (>= 32 caracteres), sem `BETTER_AUTH_URL` ou sem `DATABASE_URL`
 * (o `memoryAdapter` perderia todas as contas/sessões a cada reinício). A validação roda só na
 * 1a requisição (`getAuth()`), nunca na importação, então `next build` passa sem envs.
 * As mensagens nunca incluem o valor do segredo.
 */
function readAuthEnv(hasDatabase: boolean): AuthEnv {
  const secret = process.env.BETTER_AUTH_SECRET?.trim() || undefined;
  const baseURL = process.env.BETTER_AUTH_URL?.trim() || undefined;
  if (process.env.NODE_ENV === 'production') {
    // Também recusa o placeholder antigo do `.env.example` (longo o bastante para passar no tamanho).
    if (!secret || secret.length < MIN_SECRET_LENGTH || secret.startsWith('troque-por')) {
      throw new AuthConfigError(
        `BETTER_AUTH_SECRET ausente ou curto (mínimo ${MIN_SECRET_LENGTH} caracteres) em produção.`
      );
    }
    if (!baseURL) {
      throw new AuthConfigError('BETTER_AUTH_URL não configurada em produção.');
    }
    if (!hasDatabase) {
      throw new AuthConfigError(
        'DATABASE_URL não configurada em produção: autenticação sem banco não é permitida.'
      );
    }
  }
  return { secret, baseURL, ipAddress: readIpEnv() };
}

/**
 * Modo sem banco: o store do `memoryAdapter` é UM por processo, em `globalThis` (como os
 * repositórios em memória do container), para sobreviver ao HMR do `next dev` e ser o mesmo em
 * todas as rotas. Nada persiste entre reinícios. Em produção este caminho é recusado.
 */
const MEMORY_STORE_KEY = Symbol.for('azurechess.authMemoryStore');

function getAuthMemoryStore(): MemoryDB {
  const store = globalThis as unknown as Record<symbol, MemoryDB | undefined>;
  store[MEMORY_STORE_KEY] ??= {};
  return store[MEMORY_STORE_KEY];
}

let instance: AzureAuth | null = null;

/**
 * Better Auth do servidor (singleton lazy). Com banco: `drizzleAdapter` (tabelas `users`,
 * `sessions`, `accounts`, `verifications`); sem banco (dev/teste): `memoryAdapter`.
 *
 * `onGuestLinked` vem do container e é importado sob demanda (evita ciclo
 * container -> auth -> container e não carrega repositórios só para ler sessão).
 */
export function getAuth(): AzureAuth {
  if (instance) return instance;
  const db = getDatabase();
  const env = readAuthEnv(db !== null);
  instance = createAuth({
    db,
    secret: env.secret,
    baseURL: env.baseURL,
    ipAddress: env.ipAddress,
    ...(db ? {} : { memoryStore: getAuthMemoryStore() }),
    onGuestLinked: async (input) => {
      const { onGuestLinked } = await import('./container');
      await onGuestLinked(input);
    },
  });
  return instance;
}

/** Só para testes: descarta o singleton (ex.: trocar envs entre casos). */
export function resetAuthForTests(): void {
  instance = null;
}

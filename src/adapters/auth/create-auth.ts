import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { memoryAdapter, type MemoryDB } from 'better-auth/adapters/memory';
import { nextCookies } from 'better-auth/next-js';
import { anonymous } from 'better-auth/plugins/anonymous';
import type { Db } from '@/adapters/db-drizzle-postgres/client';
import * as schema from '@/adapters/db-drizzle-postgres/schema';
import { validateDisplayName } from './display-name';

/**
 * Como o convidado virou conta: `sign-up` (conta NOVA criada a partir da sessão anônima) ou
 * `sign-in` (entrou numa conta que JÁ existia, ou qualquer caminho não reconhecido). Quem consome
 * decide o que migrar (anti-Sybil: no `sign-in` só a trilha).
 */
export type GuestLinkKind = 'sign-up' | 'sign-in';

/** Ligação convidado -> conta: ids vêm SEMPRE da sessão validada pelo Better Auth. */
export interface GuestLinkedInput {
  fromUserId: string;
  toUserId: string;
  kind: GuestLinkKind;
}

export type OnGuestLinked = (input: GuestLinkedInput) => Promise<void>;

export const MIN_PASSWORD_LENGTH = 8;
export const GUEST_NAME = 'Convidado';

export interface CreateAuthOptions {
  /** Banco Drizzle (Postgres/PGlite). `null` => `memoryAdapter` (só dev/teste, nada persiste). */
  db: Db | null;
  /** Segredo de assinatura dos cookies/tokens. Ausente => padrão do Better Auth (rejeitado em produção). */
  secret?: string | undefined;
  baseURL?: string | undefined;
  /** Chamado uma vez quando uma sessão anônima vira conta (sign-up/sign-in a partir do convidado). */
  onGuestLinked: OnGuestLinked;
  trustedOrigins?: string[] | undefined;
  /**
   * Armazenamento do `memoryAdapter` (o Composition Root o guarda em `globalThis` para sobreviver
   * ao HMR; testes podem inspecionar). Ignorado quando `db` existe.
   */
  memoryStore?: MemoryDB | undefined;
  /** De onde vem o IP do cliente (rate limit e sessões). Ausente => padrão do Better Auth. */
  ipAddress?: ClientIpOptions | undefined;
}

/**
 * Origem do IP do cliente (`advanced.ipAddress` do Better Auth instalado).
 * - `headers`: headers lidos em ordem (padrão `x-forwarded-for`). Liste SÓ headers que o seu
 *   proxy/plataforma sobrescreve; qualquer cliente pode enviá-los.
 * - `trustedProxies`: IPs/CIDRs dos proxies. Com eles a cadeia é lida da direita para a esquerda
 *   e o 1o salto não confiável é o cliente. Sem eles, header com mais de um IP é ignorado.
 * Sem IP confiável, em produção o Better Auth usa UM balde global por rota (todos os clientes
 * dividem o limite: um atacante esgota o login de todo mundo).
 */
export interface ClientIpOptions {
  headers?: string[] | undefined;
  trustedProxies?: string[] | undefined;
}

/** Limites por IP. Sign-in/sign-up por senha herdam a regra embutida (3 req / 10 s). */
export const ANONYMOUS_SIGN_IN_RATE_LIMIT = { window: 60, max: 10 } as const;

/**
 * Tipo de ligação pelo caminho do endpoint que criou a nova sessão (`ctx.path` do Better Auth):
 * só `/sign-up/*` conta como conta nova; o resto (`/sign-in/*`, `/callback/*` social, caminho
 * ausente) é tratado como `sign-in` (falha para o lado que migra MENOS).
 */
export function guestLinkKindFromPath(path: string | undefined): GuestLinkKind {
  return typeof path === 'string' && path.startsWith('/sign-up/') ? 'sign-up' : 'sign-in';
}

function assertDisplayName(raw: unknown, isAnonymous: boolean): string {
  const result = validateDisplayName(raw, { isAnonymous });
  if (!result.ok) {
    throw APIError.from('BAD_REQUEST', { code: 'INVALID_DISPLAY_NAME', message: result.message });
  }
  return result.value;
}

/** Na edição o dado é parcial: o status anônimo vem do próprio dado ou da sessão validada. */
function sessionIsAnonymous(ctx: unknown): boolean {
  const context = (ctx as { context?: { session?: { user?: { isAnonymous?: unknown } } } } | null)
    ?.context;
  return context?.session?.user?.isAnonymous === true;
}

/** O `memoryAdapter` exige as coleções pré-criadas ("Model user not found" num store vazio). */
const MEMORY_MODELS = ['user', 'session', 'account', 'verification'] as const;

function withMemoryTables(store: MemoryDB): MemoryDB {
  for (const model of MEMORY_MODELS) store[model] ??= [];
  return store;
}

function toBetterAuthIpOptions(
  options: ClientIpOptions | undefined
): { ipAddressHeaders?: string[]; trustedProxies?: string[] } | undefined {
  const headers = options?.headers?.filter(Boolean) ?? [];
  const proxies = options?.trustedProxies?.filter(Boolean) ?? [];
  if (headers.length === 0 && proxies.length === 0) return undefined;
  return {
    ...(headers.length > 0 ? { ipAddressHeaders: headers.map((h) => h.toLowerCase()) } : {}),
    ...(proxies.length > 0 ? { trustedProxies: proxies } : {}),
  };
}

/**
 * Fábrica pura do Better Auth (sem `process.env`, sem singletons): o Composition Root
 * (`src/app/_server/auth.ts`) lê o ambiente e injeta `db`, `secret` e `onGuestLinked`.
 *
 * Segurança:
 * - Cookies: padrões do Better Auth (`HttpOnly`, `SameSite=Lax`, `Secure` quando `baseURL` é https,
 *   valor assinado com HMAC do `secret`). CSRF/origin check ficam LIGADOS (nunca desligar).
 * - Rate limit LIGADO em todos os ambientes (o padrão do Better Auth só liga em produção). Regras
 *   especiais embutidas: `/sign-in*`, `/sign-up*` = 3 req / 10 s por IP; `/sign-in/anonymous` tem
 *   regra própria mais folgada (`ANONYMOUS_SIGN_IN_RATE_LIMIT`). Armazenamento `memory`: é POR
 *   PROCESSO (cada instância/réplica conta sozinha e reinício zera). Produção com mais de uma
 *   instância precisa de `storage: 'database'` (tabela `rateLimit`, ainda não criada) ou
 *   `secondary-storage` (Redis).
 * - Nome exibido validado/normalizado em `databaseHooks` (ver `display-name.ts`).
 * - Telemetria DESLIGADA explicitamente (atenção: a env `BETTER_AUTH_TELEMETRY=true` a religaria).
 * - `onLinkAccount` roda ANTES de o plugin apagar o usuário anônimo; se `onGuestLinked` lançar, o
 *   erro propaga e o anônimo NÃO é apagado (o progresso do convidado não se perde por cascade).
 *   O `kind` (sign-up x sign-in) sai do caminho do endpoint (`guestLinkKindFromPath`).
 */
export function createAuth(options: CreateAuthOptions) {
  const { db, onGuestLinked } = options;
  const ipAddress = toBetterAuthIpOptions(options.ipAddress);
  const database = db
    ? drizzleAdapter(db, { provider: 'pg', schema, usePlural: true })
    : memoryAdapter(withMemoryTables(options.memoryStore ?? {}));

  return betterAuth({
    appName: 'AzureChess',
    ...(options.secret ? { secret: options.secret } : {}),
    ...(options.baseURL ? { baseURL: options.baseURL } : {}),
    ...(options.trustedOrigins ? { trustedOrigins: options.trustedOrigins } : {}),
    database,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
    },
    rateLimit: {
      enabled: true,
      storage: 'memory',
      customRules: {
        '/sign-in/anonymous': { ...ANONYMOUS_SIGN_IN_RATE_LIMIT },
      },
    },
    telemetry: { enabled: false },
    advanced: {
      // Explícito: o Better Auth desliga o origin check quando detecta ambiente de teste; aqui
      // ele fica ligado em TODO ambiente, para os testes exercitarem o comportamento real.
      disableOriginCheck: false,
      disableCSRFCheck: false,
      ...(ipAddress ? { ipAddress } : {}),
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: { ...user, name: assertDisplayName(user.name, user.isAnonymous === true) },
          }),
        },
        update: {
          before: async (data, ctx) => {
            if (data.name === undefined) return;
            const isAnonymous =
              typeof data.isAnonymous === 'boolean' ? data.isAnonymous : sessionIsAnonymous(ctx);
            return { data: { ...data, name: assertDisplayName(data.name, isAnonymous) } };
          },
        },
      },
    },
    plugins: [
      anonymous({
        generateName: () => GUEST_NAME,
        onLinkAccount: async ({ anonymousUser, newUser, ctx }) => {
          // A migração em si (merge do progresso + snapshot do localStorage) é do caso de uso
          // injetado (`onGuestLinked`, do container); aqui só repassamos os ids da sessão.
          await onGuestLinked({
            fromUserId: anonymousUser.user.id,
            toUserId: newUser.user.id,
            kind: guestLinkKindFromPath(ctx?.path),
          });
        },
      }),
      // Precisa ser o ÚLTIMO plugin (repassa Set-Cookie para `next/headers` em Server Actions).
      nextCookies(),
    ],
  });
}

export type AzureAuth = ReturnType<typeof createAuth>;

/** Usuário da sessão, no formato mínimo usado pelas APIs. */
export interface SessionUser {
  userId: string;
  isAnonymous: boolean;
  name: string | null;
}

/**
 * Lê a sessão a partir dos headers da requisição (cookie assinado). Sem cookie, cookie adulterado,
 * expirado ou revogado => `null`. Erros de infraestrutura (banco fora) PROPAGAM: não viram 401.
 */
export async function readSessionUser(
  auth: AzureAuth,
  headers: Headers
): Promise<SessionUser | null> {
  const result = await auth.api.getSession({ headers });
  if (!result) return null;
  const { user } = result;
  return {
    userId: user.id,
    isAnonymous: user.isAnonymous === true,
    name: user.name?.trim() ? user.name : null,
  };
}

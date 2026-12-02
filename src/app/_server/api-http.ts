import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { GamificationUseCaseDeps, UseCaseResult } from '@/core';
import { createSlidingWindowLimiter, MUTATION_RATE_LIMIT, type RateLimiter } from './rate-limit';
import type { SessionUser } from './session';

/**
 * Infraestrutura HTTP compartilhada pelos Route Handlers finos de gamificação/progresso.
 *
 * Convenções (documentadas para o front, Bloco 4):
 * - O `userId` vem SOMENTE da sessão (`getSessionUser`); corpo com chaves desconhecidas é 400.
 * - Idempotência: header `Idempotency-Key` (canônico) OU campo `idempotencyKey` no corpo
 *   (alias aceito); se vierem os dois, devem ser iguais. Formato `[A-Za-z0-9_:-]{8,128}`.
 * - `payloadHash` = SHA-256 do JSON canônico (chaves ordenadas) do corpo validado, sem a chave.
 * - 200 corpo idêntico em `applied`/`duplicate` (cabeçalho `Idempotent-Replayed: true` na repetição);
 *   409 reuso da chave com conteúdo diferente; 422 regra de negócio; 401 sem sessão; 400 entrada
 *   inválida; 413/415 corpo grande/tipo errado; 500 genérico (sem stack nem ids).
 * - Erros: `{ "error": { "code", "message", "issues"? } }`, sempre `Cache-Control: no-store`.
 * - Namespace de chaves: TODA chave vinda do cliente vira `c:${chave}` antes de chegar aos casos de
 *   uso, para nunca colidir com chaves internas (`league-transition:`, `migrate-guest:`, ...).
 *   O replay continua valendo (mesma chave do cliente => mesma chave interna).
 * - Mutações: Origin presente e diferente da origem da aplicação => 403 `FORBIDDEN_ORIGIN`
 *   (defesa em profundidade contra CSRF; sem Origin = cliente não-browser, segue); 30 req/min por
 *   usuário (janela deslizante, POR PROCESSO) => 429 `RATE_LIMITED` + `Retry-After`; corpo com teto
 *   de 16 KB em BYTES, lido por stream (413).
 */

export type { SessionUser };

export interface ApiDeps {
  /** Resolve a sessão a partir dos headers da requisição (`null` = sem sessão). */
  getSessionUser: (headers: Headers) => Promise<SessionUser | null>;
  /** Portas/serviços da aplicação (lazy: o container só é montado quando há requisição). */
  getServices: () => GamificationUseCaseDeps;
  /** Limitador das mutações; padrão: um por objeto `deps` (30 req/min por usuário, em memória). */
  rateLimiter?: RateLimiter;
}

const defaultLimiters = new WeakMap<ApiDeps, RateLimiter>();
function limiterFor(deps: ApiDeps): RateLimiter {
  if (deps.rateLimiter) return deps.rateLimiter;
  let limiter = defaultLimiters.get(deps);
  if (!limiter) {
    limiter = createSlidingWindowLimiter(MUTATION_RATE_LIMIT);
    defaultLimiters.set(deps, limiter);
  }
  return limiter;
}

/** Origem permitida: a de `BETTER_AUTH_URL`; sem ela, `localhost:3000` fora de produção; senão nenhuma. */
function allowedOrigin(): string | null {
  const configured = process.env.BETTER_AUTH_URL?.trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      return null;
    }
  }
  return process.env.NODE_ENV === 'production' ? null : 'http://localhost:3000';
}

function originAllowed(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (origin === null) return true;
  const allowed = allowedOrigin();
  return allowed !== null && origin === allowed;
}

export type ApiHandler = (request: Request) => Promise<Response>;

export const MAX_BODY_BYTES = 16 * 1024;
export const IDEMPOTENCY_KEY_REGEX = /^[A-Za-z0-9_:-]{8,128}$/;
const IDEMPOTENCY_KEY_MESSAGE =
  'Idempotency-Key inválida: use de 8 a 128 caracteres entre letras, números, "_", "-" e ":".';

export function jsonResponse(status: number, body: unknown, headers?: HeadersInit): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set('Content-Type', 'application/json; charset=utf-8');
  responseHeaders.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(body), { status, headers: responseHeaders });
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  issues?: { path: string; message: string }[]
): Response {
  return jsonResponse(status, { error: { code, message, ...(issues ? { issues } : {}) } });
}

/** Mensagens pt-BR por issue; chaves desconhecidas (ex.: `userId`) viram erro explícito. */
export function formatZodIssues(error: z.ZodError): { path: string; message: string }[] {
  return error.issues.map((issue) => {
    if (issue.code === 'unrecognized_keys') {
      return {
        path: issue.path.join('.'),
        message: `Campo(s) não permitido(s): ${issue.keys.join(', ')}.`,
      };
    }
    return { path: issue.path.join('.'), message: issue.message };
  });
}

function invalidRequest(error: z.ZodError): Response {
  return errorResponse(400, 'INVALID_REQUEST', 'Requisição inválida.', formatZodIssues(error));
}

/** JSON canônico: chaves de objetos em ordem alfabética, recursivamente. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export function sha256Hex(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

type BodyRead = { ok: true; value: unknown } | { ok: false; response: Response };

const tooLarge = (): BodyRead => ({
  ok: false,
  response: errorResponse(413, 'PAYLOAD_TOO_LARGE', 'Corpo da requisição grande demais.'),
});

/** Lê o corpo por stream com teto em BYTES (não em caracteres), abortando assim que estoura. */
async function readBodyText(request: Request): Promise<{ ok: true; text: string } | BodyRead> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return tooLarge();
  if (!request.body) return { ok: true, text: '' };
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => undefined);
      return tooLarge();
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(bytes) };
}

async function readJsonBody(request: Request): Promise<BodyRead> {
  const read = await readBodyText(request);
  if (!('text' in read)) return read;
  const { text } = read;
  if (text.trim() === '') return { ok: true, value: {} };
  const contentType = request.headers.get('content-type') ?? '';
  if (!/^application\/json\b/i.test(contentType)) {
    return {
      ok: false,
      response: errorResponse(415, 'UNSUPPORTED_MEDIA_TYPE', 'Use Content-Type: application/json.'),
    };
  }
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return {
      ok: false,
      response: errorResponse(400, 'INVALID_JSON', 'O corpo não é um JSON válido.'),
    };
  }
}

/** Campo opcional `idempotencyKey` aceito no corpo de toda mutação (alias do header). */
export const idempotencyKeyField = z
  .string({ message: 'idempotencyKey deve ser um texto.' })
  .regex(IDEMPOTENCY_KEY_REGEX, IDEMPOTENCY_KEY_MESSAGE)
  .optional();

function sanitizedLog(route: string, error: unknown): void {
  // Sem stack, mensagem nem ids: só o nome do erro (a mensagem pode carregar dados do usuário).
  console.error(
    `[api] erro inesperado em ${route}`,
    error instanceof Error ? error.name : 'unknown'
  );
}

function respond<T>(result: UseCaseResult<T>): Response {
  if (result.status === 'ok') {
    return jsonResponse(
      200,
      result.data,
      result.replayed ? { 'Idempotent-Replayed': 'true' } : undefined
    );
  }
  if (result.status === 'conflict') {
    return errorResponse(
      409,
      'IDEMPOTENCY_CONFLICT',
      'Esta chave de idempotência já foi usada com outro conteúdo.'
    );
  }
  return errorResponse(422, result.code, result.message);
}

export interface MutationContext<TBody> {
  services: GamificationUseCaseDeps;
  userId: string;
  body: Omit<TBody, 'idempotencyKey'>;
  idempotencyKey: string;
  payloadHash: string;
}

/**
 * Fábrica de handler de mutação: sessão -> corpo (tamanho/tipo/JSON) -> Zod estrito -> chave de
 * idempotência -> `payloadHash` -> caso de uso -> status HTTP.
 * `keyMode: 'none'` dispensa a chave (importação idempotente por conteúdo).
 */
export function createMutationHandler<TSchema extends z.ZodType<Record<string, unknown>>, TData>(
  deps: ApiDeps,
  options: {
    route: string;
    schema: TSchema;
    keyMode?: 'required' | 'none';
    run: (context: MutationContext<z.infer<TSchema>>) => Promise<UseCaseResult<TData>>;
  }
): ApiHandler {
  return async (request) => {
    try {
      const session = await deps.getSessionUser(request.headers);
      if (!session) {
        return errorResponse(401, 'UNAUTHENTICATED', 'Sessão ausente ou expirada.');
      }
      if (!originAllowed(request)) {
        return errorResponse(403, 'FORBIDDEN_ORIGIN', 'Origem da requisição não permitida.');
      }
      const services = deps.getServices();
      const limit = limiterFor(deps).check(session.userId, services.clock.nowMs());
      if (!limit.allowed) {
        return jsonResponse(
          429,
          {
            error: {
              code: 'RATE_LIMITED',
              message: 'Muitas requisições. Tente novamente em instantes.',
            },
          },
          { 'Retry-After': String(limit.retryAfterSec) }
        );
      }
      const bodyRead = await readJsonBody(request);
      if (!bodyRead.ok) return bodyRead.response;

      const parsed = options.schema.safeParse(bodyRead.value);
      if (!parsed.success) return invalidRequest(parsed.error);
      const { idempotencyKey: bodyKey, ...body } = parsed.data as Record<string, unknown> & {
        idempotencyKey?: string;
      };

      const headerKey = request.headers.get('idempotency-key');
      if (headerKey !== null && !IDEMPOTENCY_KEY_REGEX.test(headerKey)) {
        return errorResponse(400, 'INVALID_IDEMPOTENCY_KEY', IDEMPOTENCY_KEY_MESSAGE);
      }
      if (headerKey !== null && bodyKey !== undefined && headerKey !== bodyKey) {
        return errorResponse(
          400,
          'INVALID_IDEMPOTENCY_KEY',
          'Idempotency-Key do header difere de idempotencyKey do corpo.'
        );
      }
      const clientKey = headerKey ?? bodyKey ?? '';
      if (options.keyMode !== 'none' && clientKey === '') {
        return errorResponse(
          400,
          'IDEMPOTENCY_KEY_REQUIRED',
          'Envie o header Idempotency-Key (ou o campo idempotencyKey) nesta operação.'
        );
      }

      // Namespace: a chave do cliente nunca coincide com chaves internas do ledger.
      const idempotencyKey = clientKey === '' ? '' : `c:${clientKey}`;
      const payloadHash = sha256Hex(canonicalJson({ route: options.route, body }));
      const result = await options.run({
        services,
        userId: session.userId,
        body: body as MutationContext<z.infer<TSchema>>['body'],
        idempotencyKey,
        payloadHash,
      });
      return respond(result);
    } catch (error) {
      sanitizedLog(options.route, error);
      return errorResponse(500, 'INTERNAL_ERROR', 'Erro interno. Tente novamente em instantes.');
    }
  };
}

/** Fábrica de handler de leitura (GET): sessão -> consulta -> 200. */
export function createReadHandler<TData>(
  deps: ApiDeps,
  options: {
    route: string;
    run: (context: { services: GamificationUseCaseDeps; userId: string }) => Promise<TData>;
  }
): ApiHandler {
  return async (request) => {
    try {
      const session = await deps.getSessionUser(request.headers);
      if (!session) {
        return errorResponse(401, 'UNAUTHENTICATED', 'Sessão ausente ou expirada.');
      }
      const data = await options.run({ services: deps.getServices(), userId: session.userId });
      return jsonResponse(200, data);
    } catch (error) {
      sanitizedLog(options.route, error);
      return errorResponse(500, 'INTERNAL_ERROR', 'Erro interno. Tente novamente em instantes.');
    }
  };
}

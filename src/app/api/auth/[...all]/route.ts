import { getAuth } from '@/app/_server/auth';

/**
 * Handler do Better Auth (`/api/auth/*`). Fino: delega tudo ao `auth.handler`, que aplica
 * CSRF/origin check, rate limit e cookies seguros. `getAuth()` só roda na requisição (lazy),
 * então o `next build` não exige envs nem banco. Route Handlers não são cacheados por padrão.
 */
function handle(request: Request): Promise<Response> {
  return getAuth().handler(request);
}

export const GET = handle;
export const POST = handle;

import { createReadHandler, type ApiDeps, type ApiHandler } from './api-http';

/**
 * GET /api/progress: snapshot da trilha do usuário da SESSÃO (nunca de parâmetro). Sempre
 * `Cache-Control: no-store` (via `jsonResponse`). Arquivo separado de `api-handlers.ts` (Bloco 4).
 */
export function createProgressHandler(deps: ApiDeps): ApiHandler {
  return createReadHandler(deps, {
    route: 'GET /api/progress',
    run: ({ services, userId }) => services.trail.getSnapshot(userId),
  });
}

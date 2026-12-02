import type { ApiDeps } from './api-http';
import { getAppServices } from './container';
import { getSessionUser } from './session';

/** Dependências reais dos Route Handlers: sessão do Better Auth + container de serviços. */
export const apiDeps: ApiDeps = {
  getSessionUser: (headers) => getSessionUser(headers),
  getServices: getAppServices,
};

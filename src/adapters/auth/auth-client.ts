'use client';

import { createAuthClient } from 'better-auth/client';
import { anonymousClient } from 'better-auth/client/plugins';

/**
 * Cliente Better Auth do navegador (mesma origem, `/api/auth`). Usado só pelo bootstrap de
 * sessão de convidado (Guest-First) no Composition Root; features não importam adapters.
 */
export const authClient = createAuthClient({
  plugins: [anonymousClient()],
});

export type AppAuthClient = typeof authClient;

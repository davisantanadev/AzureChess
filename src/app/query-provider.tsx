'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import { GamificationHttpError } from '@/adapters/http/gamification-http-client';

const STALE_TIME_MS = 30_000;
const MAX_NETWORK_RETRIES = 2;

/** Retry só para falha de rede (sem status) ou 5xx; nunca para 4xx (401/422/429...). */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_NETWORK_RETRIES) return false;
  if (error instanceof GamificationHttpError) {
    return error.status === undefined || error.status >= 500;
  }
  return false;
}

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: false,
      },
      mutations: { retry: false },
    },
  });
}

/**
 * Provider único no RootLayout. O client é criado por montagem (`useState`), nunca no escopo do
 * módulo, para não vazar cache entre requisições no SSR. Não renderiza nada de dados no servidor.
 */
export function QueryProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [client] = React.useState(createAppQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

/** Chaves de cache do TanStack Query, centralizadas (invalidação cirúrgica por prefixo). */
export const queryKeys = {
  profile: ['gamification', 'profile'] as const,
  league: ['leagues', 'current'] as const,
  shop: ['shop'] as const,
  progress: ['progress'] as const,
  session: ['session'] as const,
};

/** Tudo que muda após concluir lição, errar um lance ou comprar. */
export const economyQueryKeys = [
  queryKeys.profile,
  queryKeys.league,
  queryKeys.shop,
  queryKeys.progress,
] as const;

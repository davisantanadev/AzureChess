/**
 * Dados exibidos pelo HUD de gamificação. O HUD é apresentacional: quem busca os dados
 * (TanStack Query sobre `/api/gamification/profile`) é o Composition Root em `src/app/`.
 * `status: 'loading'` mostra um esqueleto acessível; `'unavailable'` esconde os números
 * (modo offline) sem quebrar a página.
 */
export type GamificationHudData =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | {
      status: 'ready';
      streak: { count: number; atRisk: boolean; freezes: number; maxFreezes: number };
      hearts: { current: number; max: number; isPremium: boolean; nextRefillInMs: number | null };
      gems: number;
      account: { kind: 'guest' } | { kind: 'member'; name: string };
    };

export type GamificationHudProps = {
  data: GamificationHudData;
  /** Destino do chip da conta (`/conta`). */
  accountHref: string;
  className?: string;
};

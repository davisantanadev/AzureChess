'use client';

import * as React from 'react';
import { GamificationHudSlot } from '@/app/_client/gamification-hud-slot';
import { getTrailProgressPort } from '@/app/_client/trail-progress';
import { TrailView } from '@/features/trail/trail-view';
import type { SectionDefinition } from '@/contracts';

/**
 * Raiz client-side da Trilha: injeta a porta de progresso (singleton por aba)
 * sem passar funções pela fronteira RSC -> Client (mesmo padrão de `lesson-player-root.tsx`).
 * O HUD de gamificação fica no topo (renderiza só com `QueryClientProvider`).
 */
export function TrailRoot({ sections }: { sections: SectionDefinition[] }): React.JSX.Element {
  const progressPort = getTrailProgressPort();
  return (
    <>
      <GamificationHudSlot className="mb-4" />
      <TrailView sections={sections} progressPort={progressPort} />
    </>
  );
}

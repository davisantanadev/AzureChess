'use client';

import * as React from 'react';
import { getTrailProgressPort } from '@/app/_client/trail-progress';
import { TrailView } from '@/features/trail/trail-view';
import type { SectionDefinition } from '@/contracts';

/**
 * Raiz client-side da Trilha: injeta a porta de progresso (singleton por aba)
 * sem passar funções pela fronteira RSC -> Client (mesmo padrão de `lesson-player-root.tsx`).
 */
export function TrailRoot({ sections }: { sections: SectionDefinition[] }): React.JSX.Element {
  const progressPort = getTrailProgressPort();
  return <TrailView sections={sections} progressPort={progressPort} />;
}

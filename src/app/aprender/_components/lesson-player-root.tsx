'use client';

import * as React from 'react';
import { createWebAudioSfxAdapter } from '@/adapters/audio-sfx/web-audio-sfx-adapter';
import { getTrailProgressPort } from '@/app/_client/trail-progress';
import { LessonPlayer } from '@/features/lesson-player/lesson-player';
import type { LessonPlayerData } from '@/contracts';

/**
 * Raiz client-side de composição do player: instancia os adapters no navegador
 * sem passar funções pela fronteira RSC -> Client (mesmo padrão de `workbench-root.tsx`).
 */
export function LessonPlayerRoot({ data }: { data: LessonPlayerData }): React.JSX.Element {
  const audioPort = React.useMemo(() => createWebAudioSfxAdapter(), []);
  const progressPort = getTrailProgressPort();
  return <LessonPlayer {...data} audioPort={audioPort} progressPort={progressPort} />;
}

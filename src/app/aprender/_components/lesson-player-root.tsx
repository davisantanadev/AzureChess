'use client';

import { QueryClientContext } from '@tanstack/react-query';
import * as React from 'react';
import { createWebAudioSfxAdapter } from '@/adapters/audio-sfx/web-audio-sfx-adapter';
import { gamificationApi } from '@/app/_client/gamification-api';
import { GamificationHudSlot } from '@/app/_client/gamification-hud-slot';
import { getTrailProgressPort } from '@/app/_client/trail-progress';
import { LessonPlayer } from '@/features/lesson-player/lesson-player';
import type { LessonPlayerData } from '@/contracts';
import { createLessonGamificationPort, getPracticeHref } from './lesson-gamification';

const createIdempotencyKey = (): string => crypto.randomUUID();

/**
 * Raiz client-side de composição do player: instancia os adapters no navegador
 * sem passar funções pela fronteira RSC -> Client (mesmo padrão de `workbench-root.tsx`).
 * Liga a gamificação (HTTP + TanStack Query) e o HUD no topo.
 */
const subscribeNever = (): (() => void) => () => undefined;

/**
 * `null` = ainda desconhecido (servidor e 1º render de hidratação, sem mismatch); no cliente lê o
 * snapshot local de forma síncrona. `localStorage` não notifica a própria aba, então não assina.
 */
function useIsLessonCompleted(lessonId: string, enabled: boolean): boolean | null {
  return React.useSyncExternalStore(
    subscribeNever,
    () => (enabled ? getTrailProgressPort().load().completedLessonIds.includes(lessonId) : false),
    () => null
  );
}

export function LessonPlayerRoot({ data }: { data: LessonPlayerData }): React.JSX.Element {
  const audioPort = React.useMemo(() => createWebAudioSfxAdapter(), []);
  const progressPort = getTrailProgressPort();
  const queryClient = React.useContext(QueryClientContext) ?? null;
  const gamification = React.useMemo(
    () =>
      createLessonGamificationPort({
        api: gamificationApi,
        queryClient,
        getPracticeHref: () => getPracticeHref(getTrailProgressPort().load()),
      }),
    [queryClient]
  );
  const completed = useIsLessonCompleted(data.activityId, data.mode === 'lesson');
  return (
    <LessonPlayer
      {...data}
      audioPort={audioPort}
      progressPort={progressPort}
      // Enquanto `completed` é desconhecido (SSR/hidratação) a porta fica ausente: o player só
      // chama `getHearts` quando já sabemos se a lição é prática (RN04).
      {...(completed === null ? {} : { gamification, practiceMode: completed })}
      createIdempotencyKey={createIdempotencyKey}
      hud={<GamificationHudSlot density="compact" />}
    />
  );
}

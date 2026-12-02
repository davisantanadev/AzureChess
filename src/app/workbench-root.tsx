'use client';

import * as React from 'react';
import { createWebAudioSfxAdapter } from '@/adapters/audio-sfx/web-audio-sfx-adapter';
import { BoardWorkbench } from '@/features/board-workbench/board-workbench';

/**
 * Raiz client-side de composição que instancia `WebAudioSfxAdapter` no navegador
 * sem cruzar funções pela fronteira de serialização RSC do Next.js App Router.
 */
export function WorkbenchRoot(): React.JSX.Element {
  const audioPort = React.useMemo(() => createWebAudioSfxAdapter(), []);
  return <BoardWorkbench audioPort={audioPort} />;
}

'use client';

import { QueryClientContext } from '@tanstack/react-query';
import * as React from 'react';
import { useGamificationHudData } from '@/app/_client/use-gamification-hud';
import {
  GamificationHud,
  type GamificationHudComponentProps,
} from '@/shared/design-system/gamification-hud';

const ACCOUNT_HREF = '/conta';

type SlotProps = Pick<GamificationHudComponentProps, 'density'> & { className?: string };

function ConnectedHud({ className, density }: SlotProps): React.JSX.Element {
  const data = useGamificationHudData();
  return (
    <GamificationHud
      data={data}
      accountHref={ACCOUNT_HREF}
      {...(density !== undefined ? { density } : {})}
      {...(className !== undefined ? { className } : {})}
    />
  );
}

/**
 * HUD ligado aos dados reais. Sem `QueryClientProvider` na árvore (testes isolados, ilhas fora
 * do RootLayout) não renderiza nada: a trilha e o player seguem funcionando offline.
 */
export function GamificationHudSlot({ className, density }: SlotProps): React.JSX.Element | null {
  const queryClient = React.useContext(QueryClientContext);
  if (!queryClient) return null;
  return (
    <ConnectedHud
      {...(className !== undefined ? { className } : {})}
      {...(density !== undefined ? { density } : {})}
    />
  );
}

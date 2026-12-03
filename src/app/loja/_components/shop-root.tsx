'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import type { GamificationHttpResult } from '@/adapters/http/gamification-http-client';
import { createAttemptKeys, newIdempotencyKey } from '@/app/_client/attempt-keys';
import { gamificationApi } from '@/app/_client/gamification-api';
import { GamificationHudSlot } from '@/app/_client/gamification-hud-slot';
import { queryKeys } from '@/app/_client/query-keys';
import { canRetryGuestBootstrap, runGuestBootstrap } from '@/app/guest-session-bootstrap';
import { useSessionInfo } from '@/app/_client/use-session-info';
import { ShopView, type ShopActionResult, type ShopViewProps } from '@/features/shop';
import type { BoardThemeId, ShopItemId } from '@/contracts';

export { newIdempotencyKey };

function toActionResult<T>(result: GamificationHttpResult<T>): ShopActionResult {
  if (result.ok) return { ok: true };
  if (result.kind === 'rule') return { ok: false, code: result.code, message: result.message };
  return { ok: false, message: result.message };
}

/**
 * Raiz client-side da Loja: liga a feature às queries/mutations. Compra/equipar invalidam
 * perfil e loja, então HUD, saldo e o tema do tabuleiro (BoardThemeSync) se atualizam juntos.
 */
export function ShopRoot(): React.JSX.Element {
  const queryClient = useQueryClient();
  const session = useSessionInfo();
  const hasSession = session.data?.hasSession === true;
  const hudSettled = session.data?.hasSession === false && session.data.settled === true;
  // Idempotência por intenção: reenvio após falha de rede reutiliza a chave (o servidor deduplica);
  // chave nova só depois de um resultado definitivo (sucesso ou recusa de regra).
  const attemptKeys = React.useRef(createAttemptKeys()).current;
  const shop = useQuery({
    queryKey: queryKeys.shop,
    queryFn: gamificationApi.fetchShop,
    enabled: hasSession,
  });

  const refresh = React.useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.profile }),
        queryClient.invalidateQueries({ queryKey: queryKeys.shop }),
      ]),
    [queryClient]
  );

  const purchase = useMutation({
    mutationFn: (itemId: ShopItemId) =>
      gamificationApi.purchase({
        idempotencyKey: attemptKeys.createKeyForAttempt(`purchase:${itemId}`),
        itemId,
      }),
  });
  const equip = useMutation({
    mutationFn: (themeId: BoardThemeId) =>
      gamificationApi.equip({
        idempotencyKey: attemptKeys.createKeyForAttempt(`equip:${themeId}`),
        themeId,
      }),
  });

  const onPurchase = async (itemId: ShopItemId): Promise<ShopActionResult> => {
    const result = await purchase.mutateAsync(itemId);
    if (result.ok || result.kind === 'rule') attemptKeys.release(`purchase:${itemId}`);
    await refresh();
    return toActionResult(result);
  };
  const onEquip = async (themeId: BoardThemeId): Promise<ShopActionResult> => {
    const result = await equip.mutateAsync(themeId);
    if (result.ok || result.kind === 'rule') attemptKeys.release(`equip:${themeId}`);
    await refresh();
    return toActionResult(result);
  };

  let status: ShopViewProps['status'] = 'ready';
  if (session.isError || shop.isError) status = 'unavailable';
  else if (!session.data) status = 'loading';
  else if (!hasSession) status = hudSettled ? 'unavailable' : 'loading';
  else if (!shop.data) status = 'loading';

  return (
    <>
      <GamificationHudSlot className="mb-4" />
      <ShopView
        status={status}
        data={shop.data}
        onPurchase={onPurchase}
        onEquip={onEquip}
        onRetry={() => {
          if (canRetryGuestBootstrap()) void runGuestBootstrap(queryClient);
          void queryClient.invalidateQueries({ queryKey: queryKeys.session });
          void shop.refetch();
        }}
      />
    </>
  );
}

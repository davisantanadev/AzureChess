'use client';

import * as React from 'react';
import { Check, Gem, Heart, ShieldCheck } from 'lucide-react';
import { BOARD_THEME_IDS, type BoardThemeId, type ShopItem, type ShopItemId } from '@/contracts';
import { JuicyButton } from '@/shared/design-system/juicy-button';
import { cn } from '@/shared/lib/cn';
import { BoardThemePreview } from './board-theme-preview';
import { PurchaseDialog } from './purchase-dialog';
import { describeShopError } from './shop-errors';
import type { ShopActionResult, ShopViewData, ShopViewProps } from './shop-types';

const DEFAULT_THEME_ID: BoardThemeId = 'azure_slate';
const DEFAULT_THEME = {
  name: 'Azure Slate',
  description: 'O tabuleiro azul padrão do AzureChess. Sempre disponível.',
} as const;

const gemsText = (n: number): string => (n === 1 ? '1 gema' : `${n} gemas`);

function Price({ gems }: { gems: number }): React.JSX.Element {
  return (
    <span className="inline-flex items-center gap-1 font-bold">
      <Gem aria-hidden="true" className="h-4 w-4 text-ac-primary" />
      <span aria-hidden="true">{gems}</span>
      <span className="sr-only">{gemsText(gems)}</span>
    </span>
  );
}

type Feedback = { kind: 'success' | 'error'; text: string };

interface PendingPurchase {
  item: ShopItem;
  opener: HTMLElement | null;
}

interface ThemeCard {
  id: BoardThemeId;
  name: string;
  description: string;
  priceGems: number;
}

export function ShopView({
  status,
  data,
  onPurchase,
  onEquip,
  onRetry,
}: ShopViewProps): React.JSX.Element {
  const [confirming, setConfirming] = React.useState<PendingPurchase | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [dialogError, setDialogError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<Feedback | null>(null);
  const feedbackRef = React.useRef<HTMLDivElement>(null);

  if (status === 'loading') {
    return (
      <p role="status" className="py-8 text-center font-bold text-ac-text-muted">
        Carregando a loja…
      </p>
    );
  }
  if (status === 'unavailable' || !data) {
    return (
      <div role="alert" className="rounded-2xl border-2 border-ac-border bg-ac-surface p-5">
        <p className="font-bold">Não foi possível abrir a loja agora.</p>
        <p className="mt-1 text-sm text-ac-text-muted">
          Verifique sua conexão e tente de novo. Suas gemas continuam seguras.
        </p>
        {onRetry ? (
          <JuicyButton className="mt-4" variant="primary" onClick={onRetry}>
            Tentar de novo
          </JuicyButton>
        ) : null}
      </div>
    );
  }

  const shop: ShopViewData = data;
  const itemById = (id: string): ShopItem | undefined => shop.items.find((i) => i.id === id);
  const freeze = itemById('streak_freeze');
  const refill = itemById('heart_refill');
  const themes: ThemeCard[] = [
    { id: DEFAULT_THEME_ID, ...DEFAULT_THEME, priceGems: 0 },
    ...BOARD_THEME_IDS.flatMap((id): ThemeCard[] => {
      const item = id === DEFAULT_THEME_ID ? undefined : itemById(id);
      return item
        ? [{ id, name: item.name, description: item.description, priceGems: item.priceGems }]
        : [];
    }),
  ];

  const closeDialog = (): void => {
    const opener = confirming?.opener;
    setConfirming(null);
    setDialogError(null);
    // Devolve o foco ao botão de origem; se ele sumiu (ex.: virou "Estoque cheio"), vai ao aviso.
    queueMicrotask(() => {
      if (opener?.isConnected && !(opener as HTMLButtonElement).disabled) opener.focus();
      else feedbackRef.current?.focus();
    });
  };

  const confirmPurchase = async (): Promise<void> => {
    if (!confirming || busy) return;
    const { item } = confirming;
    setBusy(true);
    setDialogError(null);
    let result: ShopActionResult;
    try {
      result = await onPurchase(item.id as ShopItemId);
    } catch {
      result = { ok: false };
    }
    setBusy(false);
    if (result.ok) {
      setFeedback({ kind: 'success', text: `Compra concluída: ${item.name}.` });
      closeDialog();
    } else {
      setDialogError(describeShopError(result.code, result.message));
    }
  };

  const equipTheme = async (themeId: BoardThemeId, name: string): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    let result: ShopActionResult;
    try {
      result = await onEquip(themeId);
    } catch {
      result = { ok: false };
    }
    setBusy(false);
    setFeedback(
      result.ok
        ? { kind: 'success', text: `Tema equipado: ${name}.` }
        : { kind: 'error', text: describeShopError(result.code, result.message) }
    );
  };

  const openConfirm = (item: ShopItem, event: React.MouseEvent<HTMLButtonElement>): void => {
    setFeedback(null);
    setDialogError(null);
    setConfirming({ item, opener: event.currentTarget });
  };

  const cardClass = 'rounded-2xl border-2 border-ac-border bg-ac-surface p-4';

  return (
    <div className="flex flex-col gap-8">
      <p
        aria-live="polite"
        data-testid="shop-balance"
        className="inline-flex w-fit items-center gap-2 rounded-2xl border-2 border-ac-border bg-ac-surface-elevated px-4 py-2 font-display text-lg font-bold"
      >
        <Gem aria-hidden="true" className="h-6 w-6 text-ac-primary" />
        <span>Saldo:</span>
        <span>{gemsText(shop.gems)}</span>
      </p>

      <div
        ref={feedbackRef}
        tabIndex={-1}
        role="status"
        className={cn(
          'outline-none',
          feedback?.kind === 'success' &&
            'rounded-xl border-2 border-ac-success bg-ac-surface px-4 py-3 text-sm font-bold text-ac-text'
        )}
      >
        {feedback?.kind === 'success' ? (
          <>
            <span aria-hidden="true">✓ </span>
            {feedback.text}
          </>
        ) : null}
      </div>
      <div
        role="alert"
        // Com o diálogo modal aberto a página fica inerte; o erro da compra é mostrado no diálogo.
        aria-hidden={confirming ? true : undefined}
        className={cn(
          feedback?.kind === 'error' &&
            'rounded-xl border-2 border-ac-danger bg-ac-surface px-4 py-3 text-sm font-bold text-ac-danger-text'
        )}
      >
        {feedback?.kind === 'error' ? (
          <>
            <span aria-hidden="true">! </span>
            {feedback.text}
          </>
        ) : null}
      </div>

      <section aria-labelledby="shop-energy" className="flex flex-col gap-3">
        <h2 id="shop-energy" className="font-display text-xl font-bold">
          Energia &amp; Proteção
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {freeze ? (
            <li className={cardClass}>
              <div className="flex items-center gap-2">
                <ShieldCheck aria-hidden="true" className="h-6 w-6 text-ac-primary" />
                <h3 className="font-display text-lg font-bold">{freeze.name}</h3>
              </div>
              <p className="mt-1 text-sm text-ac-text-muted">{freeze.description}</p>
              <p className="mt-2 font-bold" data-testid="freeze-count">
                <span className="sr-only">Estoque: </span>
                {shop.streakFreezes}/{shop.maxStreakFreezes}
              </p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <Price gems={freeze.priceGems} />
                {shop.streakFreezes >= shop.maxStreakFreezes ? (
                  <JuicyButton variant="outline" disabled>
                    Estoque cheio
                  </JuicyButton>
                ) : (
                  <JuicyButton
                    variant="primary"
                    disabled={busy}
                    aria-label={`Comprar ${freeze.name}`}
                    onClick={(e) => openConfirm(freeze, e)}
                  >
                    Comprar
                  </JuicyButton>
                )}
              </div>
            </li>
          ) : null}
          {refill ? (
            <li className={cardClass}>
              <div className="flex items-center gap-2">
                <Heart aria-hidden="true" className="h-6 w-6 text-ac-danger-text" />
                <h3 className="font-display text-lg font-bold">{refill.name}</h3>
              </div>
              <p className="mt-1 text-sm text-ac-text-muted">{refill.description}</p>
              <p className="mt-2 font-bold" data-testid="hearts-count">
                <span className="sr-only">Corações: </span>
                {shop.isPremium ? 'Ilimitados' : `${shop.hearts}/${shop.maxHearts}`}
              </p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <Price gems={refill.priceGems} />
                {shop.isPremium ? (
                  <JuicyButton variant="outline" disabled>
                    Premium
                  </JuicyButton>
                ) : shop.hearts >= shop.maxHearts ? (
                  <JuicyButton variant="outline" disabled>
                    Corações cheios
                  </JuicyButton>
                ) : (
                  <JuicyButton
                    variant="primary"
                    disabled={busy}
                    aria-label={`Comprar ${refill.name}`}
                    onClick={(e) => openConfirm(refill, e)}
                  >
                    Comprar
                  </JuicyButton>
                )}
              </div>
            </li>
          ) : null}
        </ul>
      </section>

      <section aria-labelledby="shop-themes" className="flex flex-col gap-3">
        <h2 id="shop-themes" className="font-display text-xl font-bold">
          Temas de Tabuleiro
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {themes.map((theme) => {
            const owned =
              theme.id === DEFAULT_THEME_ID ||
              (shop.ownedItemIds as readonly string[]).includes(theme.id);
            const equipped = shop.equippedBoardTheme === theme.id;
            const item = itemById(theme.id);
            return (
              <li
                key={theme.id}
                data-testid={`theme-card-${theme.id}`}
                data-equipped={equipped}
                className={cn(cardClass, equipped && 'border-ac-primary')}
              >
                <div className="flex gap-4">
                  <BoardThemePreview themeId={theme.id} />
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold">{theme.name}</h3>
                    <p className="mt-1 text-sm text-ac-text-muted">{theme.description}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  {owned ? (
                    <span className="text-sm font-bold">
                      {theme.priceGems === 0 ? 'Grátis' : 'Você possui'}
                    </span>
                  ) : (
                    <Price gems={theme.priceGems} />
                  )}
                  {equipped ? (
                    <JuicyButton variant="outline" disabled>
                      <Check aria-hidden="true" className="h-5 w-5" />
                      Equipado
                    </JuicyButton>
                  ) : owned ? (
                    <JuicyButton
                      variant="success"
                      disabled={busy}
                      aria-label={`Equipar ${theme.name}`}
                      onClick={() => void equipTheme(theme.id, theme.name)}
                    >
                      Equipar
                    </JuicyButton>
                  ) : (
                    <JuicyButton
                      variant="primary"
                      disabled={busy || !item}
                      aria-label={`Comprar ${theme.name}`}
                      onClick={(e) => item && openConfirm(item, e)}
                    >
                      Comprar
                    </JuicyButton>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {confirming ? (
        <PurchaseDialog
          itemName={confirming.item.name}
          priceGems={confirming.item.priceGems}
          gems={shop.gems}
          busy={busy}
          error={dialogError}
          onConfirm={() => void confirmPurchase()}
          onCancel={closeDialog}
        />
      ) : null}
    </div>
  );
}

import type { BoardThemeId, ShopItem, ShopItemId } from '@/contracts';

/** Dados que a loja precisa para renderizar (espelham `GET /api/shop`, sem acoplar à camada HTTP). */
export interface ShopViewData {
  gems: number;
  hearts: number;
  maxHearts: number;
  streakFreezes: number;
  maxStreakFreezes: number;
  isPremium: boolean;
  ownedItemIds: readonly ShopItemId[];
  equippedBoardTheme: BoardThemeId;
  items: readonly ShopItem[];
}

/** Resultado de uma ação (porta de saída da feature): a raiz do app traduz HTTP -> isto. */
export type ShopActionResult = { ok: true } | { ok: false; code?: string; message?: string };

export interface ShopViewProps {
  status: 'loading' | 'ready' | 'unavailable';
  data?: ShopViewData | undefined;
  onPurchase(itemId: ShopItemId): Promise<ShopActionResult>;
  onEquip(themeId: BoardThemeId): Promise<ShopActionResult>;
  onRetry?: (() => void) | undefined;
}

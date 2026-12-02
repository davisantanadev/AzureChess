/** Motor da loja (puro, imutável, determinístico): catálogo pt-BR, compra e equipar tema. */
import { DEFAULT_HEART_REFILL_COST_GEMS, refillHeartsByGems } from './hearts-engine';
import {
  BOARD_THEME_IDS,
  DEFAULT_BOARD_THEME,
  type BoardThemeId,
  type GamificationProfile,
  type ShopItem,
  type ShopItemId,
} from '../../contracts/gamification-schema';

const CATALOG_ITEMS: ShopItem[] = [
  {
    id: 'streak_freeze',
    category: 'energy',
    name: 'Proteção de Ofensiva',
    description:
      'Cobre automaticamente 1 dia de ausência e preserva sua ofensiva. Estoque máximo: 2.',
    priceGems: 200,
    consumable: true,
    maxStock: 2,
  },
  {
    id: 'heart_refill',
    category: 'energy',
    name: 'Recarga de Corações',
    description: 'Enche todos os seus corações na hora.',
    priceGems: DEFAULT_HEART_REFILL_COST_GEMS,
    consumable: true,
    maxStock: null,
  },
  {
    id: 'board_theme_emerald',
    category: 'board_theme',
    name: 'Esmeralda Tática',
    description: 'Tabuleiro em tons de verde esmeralda, com ótimo contraste.',
    priceGems: 300,
    consumable: false,
    maxStock: null,
  },
  {
    id: 'board_theme_classic_wood',
    category: 'board_theme',
    name: 'Madeira Clássica',
    description: 'O visual tradicional de tabuleiro de madeira.',
    priceGems: 400,
    consumable: false,
    maxStock: null,
  },
  {
    id: 'board_theme_royal_night',
    category: 'board_theme',
    name: 'Noite Real',
    description: 'Tabuleiro escuro em azul e dourado para jogar à noite.',
    priceGems: 500,
    consumable: false,
    maxStock: null,
  },
];

/** Catálogo imutável (congelado em profundidade): nenhum chamador consegue alterar preço/regra. */
export const SHOP_CATALOG: readonly Readonly<ShopItem>[] = Object.freeze(
  CATALOG_ITEMS.map((item) => Object.freeze({ ...item }))
);

export type PurchaseErrorCode =
  | 'INSUFFICIENT_GEMS'
  | 'ALREADY_OWNED'
  | 'STOCK_FULL'
  | 'HEARTS_FULL'
  | 'PREMIUM_UNLIMITED'
  | 'UNKNOWN_ITEM';

export type PurchaseResult =
  | { ok: true; profile: GamificationProfile; ownedItemIds: ShopItemId[]; gemsSpent: number }
  | { ok: false; code: PurchaseErrorCode; message: string };

const fail = (code: PurchaseErrorCode, message: string): PurchaseResult => ({
  ok: false,
  code,
  message,
});

/**
 * Compra um item. Ordem das validações: item existe, já possui (temas), estoque cheio
 * (freeze), corações cheios após regenerar/premium (recarga, via hearts-engine) e, por último, saldo de gemas.
 * Consumíveis não entram em `ownedItemIds`; temas entram e NÃO são equipados automaticamente.
 */
export function purchaseShopItem(
  profile: GamificationProfile,
  ownedItemIds: readonly ShopItemId[],
  itemId: string,
  nowMs: number
): PurchaseResult {
  const item = SHOP_CATALOG.find((i) => i.id === itemId);
  if (!item) return fail('UNKNOWN_ITEM', 'Esse item não existe na loja.');

  if (!item.consumable && ownedItemIds.includes(item.id)) {
    return fail('ALREADY_OWNED', `Você já possui "${item.name}".`);
  }

  if (
    item.id === 'streak_freeze' &&
    item.maxStock !== null &&
    profile.streakFreezes >= item.maxStock
  ) {
    return fail('STOCK_FULL', `Você já tem o máximo de ${item.maxStock} Proteções de Ofensiva.`);
  }

  if (item.id === 'heart_refill') {
    // Regenera ANTES de validar (RN04): delega ao hearts-engine; preço único vem do catálogo.
    const refill = refillHeartsByGems(profile, nowMs, item.priceGems);
    if (!refill.ok) {
      if (refill.code === 'PREMIUM') {
        return fail('PREMIUM_UNLIMITED', 'Premium já tem corações ilimitados.');
      }
      if (refill.code === 'HEARTS_FULL')
        return fail('HEARTS_FULL', 'Seus corações já estão cheios.');
      return fail(
        'INSUFFICIENT_GEMS',
        `Gemas insuficientes: faltam ${item.priceGems - profile.gems} gemas.`
      );
    }
    const { hearts, heartsUpdatedAtMs, gems } = refill.state;
    return {
      ok: true,
      profile: { ...profile, hearts, heartsUpdatedAtMs, gems },
      ownedItemIds: [...ownedItemIds],
      gemsSpent: item.priceGems,
    };
  }

  if (profile.gems < item.priceGems) {
    return fail(
      'INSUFFICIENT_GEMS',
      `Gemas insuficientes: faltam ${item.priceGems - profile.gems} gemas.`
    );
  }

  const paid: GamificationProfile = { ...profile, gems: profile.gems - item.priceGems };
  let next = paid;
  let owned = [...ownedItemIds];

  if (item.id === 'streak_freeze') {
    next = { ...paid, streakFreezes: paid.streakFreezes + 1 };
  } else {
    owned = [...owned, item.id];
  }

  return { ok: true, profile: next, ownedItemIds: owned, gemsSpent: item.priceGems };
}

export type EquipResult =
  { ok: true; profile: GamificationProfile } | { ok: false; code: 'NOT_OWNED'; message: string };

const isBoardThemeId = (value: string): value is BoardThemeId =>
  (BOARD_THEME_IDS as readonly string[]).includes(value);

/** Equipa um tema. `azure_slate` (padrão) é sempre permitido; temas inválidos retornam NOT_OWNED. */
export function equipBoardTheme(
  profile: GamificationProfile,
  ownedItemIds: readonly ShopItemId[],
  themeId: string
): EquipResult {
  const allowed =
    isBoardThemeId(themeId) &&
    (themeId === DEFAULT_BOARD_THEME || (ownedItemIds as readonly string[]).includes(themeId));
  if (!allowed || !isBoardThemeId(themeId)) {
    return { ok: false, code: 'NOT_OWNED', message: 'Você ainda não possui esse tema.' };
  }
  return { ok: true, profile: { ...profile, equippedBoardTheme: themeId } };
}

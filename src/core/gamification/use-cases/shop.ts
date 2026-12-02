import type { BoardThemeId, ShopItemId } from '@/contracts/gamification-schema';
import { equipBoardTheme, purchaseShopItem } from '../shop-engine';
import { ensureProfile } from './profile-defaults';
import {
  rejected,
  type GamificationUseCaseDeps,
  type IdempotentInput,
  type UseCaseResult,
} from './types';

export interface PurchaseOutcome {
  itemId: string;
  gemsSpent: number;
  gems: number;
  hearts: number;
  streakFreezes: number;
  ownedItemIds: ShopItemId[];
}

export interface EquipOutcome {
  equippedBoardTheme: BoardThemeId;
}

interface RuleError {
  code: string;
  message: string;
}

/** Compra na loja (`purchaseShopItem`): recusa de regra vira `rejected` com o código do motor. */
export async function purchase(
  deps: GamificationUseCaseDeps,
  input: IdempotentInput & { itemId: string }
): Promise<UseCaseResult<PurchaseOutcome>> {
  const nowMs = deps.clock.nowMs();
  await ensureProfile(deps, input.userId, nowMs);
  const event = await deps.gamification.applyEconomicEvent<RuleError, PurchaseOutcome>(
    input.userId,
    {
      idempotencyKey: input.idempotencyKey,
      eventType: 'shop_purchase',
      payloadHash: input.payloadHash,
      mutate: (profile, owned) => {
        const bought = purchaseShopItem(profile, owned, input.itemId, nowMs);
        if (!bought.ok) return { error: { code: bought.code, message: bought.message } };
        return {
          profile: bought.profile,
          ownedItemIds: bought.ownedItemIds,
          result: {
            itemId: input.itemId,
            gemsSpent: bought.gemsSpent,
            gems: bought.profile.gems,
            hearts: bought.profile.hearts,
            streakFreezes: bought.profile.streakFreezes,
            ownedItemIds: bought.ownedItemIds,
          },
        };
      },
    }
  );
  if (event.status === 'conflict') return { status: 'conflict' };
  if (event.status === 'rejected') return rejected(event.error.code, event.error.message);
  if (event.result === undefined) return rejected('PURCHASE_REJECTED', 'Compra não concluída.');
  return { status: 'ok', replayed: event.status === 'duplicate', data: event.result };
}

/** Equipa um tema de tabuleiro possuído (`azure_slate` é sempre permitido). */
export async function equip(
  deps: GamificationUseCaseDeps,
  input: IdempotentInput & { themeId: string }
): Promise<UseCaseResult<EquipOutcome>> {
  const nowMs = deps.clock.nowMs();
  await ensureProfile(deps, input.userId, nowMs);
  const event = await deps.gamification.applyEconomicEvent<RuleError, EquipOutcome>(input.userId, {
    idempotencyKey: input.idempotencyKey,
    eventType: 'shop_equip',
    payloadHash: input.payloadHash,
    mutate: (profile, owned) => {
      const equipped = equipBoardTheme(profile, owned, input.themeId);
      if (!equipped.ok) return { error: { code: equipped.code, message: equipped.message } };
      return {
        profile: equipped.profile,
        result: { equippedBoardTheme: equipped.profile.equippedBoardTheme },
      };
    },
  });
  if (event.status === 'conflict') return { status: 'conflict' };
  if (event.status === 'rejected') return rejected(event.error.code, event.error.message);
  if (event.result === undefined) return rejected('EQUIP_REJECTED', 'Tema não equipado.');
  return { status: 'ok', replayed: event.status === 'duplicate', data: event.result };
}

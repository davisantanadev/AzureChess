import { describe, expect, it } from 'vitest';
import {
  MAX_HEARTS,
  MAX_STREAK_FREEZES,
  ShopItemSchema,
  GamificationProfileSchema,
  LeagueStandingEntrySchema,
  DEFAULT_LEAGUE_TIER,
  DEFAULT_BOARD_THEME,
  type GamificationProfile,
  type ShopItemId,
} from '../../../src/contracts/gamification-schema';
import {
  DEFAULT_HEART_REFILL_COST_GEMS,
  HEART_REFILL_INTERVAL_MS,
} from '../../../src/core/gamification/hearts-engine';
import {
  SHOP_CATALOG,
  equipBoardTheme,
  purchaseShopItem,
} from '../../../src/core/gamification/shop-engine';

const NOW = 1_800_000_000_000;

const profile = (over: Partial<GamificationProfile> = {}): GamificationProfile => ({
  xpTotal: 0,
  gems: 1000,
  hearts: 3,
  heartsUpdatedAtMs: NOW,
  isPremium: false,
  streakCount: 0,
  streakLastActivityDate: null,
  streakTimezone: 'America/Sao_Paulo',
  streakFreezes: 0,
  equippedBoardTheme: DEFAULT_BOARD_THEME,
  leagueTier: 'peao',
  leagueWeekKey: null,
  ...over,
});

describe('shop-engine — catálogo', () => {
  it('RN_loja_catalogo_tem_precos_e_regras_definidos_em_pt_BR', () => {
    const byId = Object.fromEntries(SHOP_CATALOG.map((i) => [i.id, i]));
    expect(SHOP_CATALOG.map((i) => i.id).sort()).toEqual(
      [
        'board_theme_classic_wood',
        'board_theme_emerald',
        'board_theme_royal_night',
        'heart_refill',
        'streak_freeze',
      ].sort()
    );
    expect(byId.streak_freeze).toMatchObject({
      name: 'Proteção de Ofensiva',
      priceGems: 200,
      consumable: true,
      maxStock: 2,
    });
    expect(byId.heart_refill).toMatchObject({
      name: 'Recarga de Corações',
      priceGems: 350,
      consumable: true,
    });
    expect(byId.board_theme_emerald).toMatchObject({
      name: 'Esmeralda Tática',
      priceGems: 300,
      consumable: false,
    });
    expect(byId.board_theme_classic_wood).toMatchObject({
      name: 'Madeira Clássica',
      priceGems: 400,
      consumable: false,
    });
    expect(byId.board_theme_royal_night).toMatchObject({
      name: 'Noite Real',
      priceGems: 500,
      consumable: false,
    });
    for (const item of SHOP_CATALOG) expect(ShopItemSchema.safeParse(item).success).toBe(true);
  });
});

describe('shop-engine — purchaseShopItem', () => {
  it('RN_loja_compra_de_freeze_debita_saldo_exato_e_incrementa_estoque', () => {
    const p = profile({ gems: 200, streakFreezes: 1 });
    const r = purchaseShopItem(p, [], 'streak_freeze', NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.profile.gems).toBe(0);
    expect(r.profile.streakFreezes).toBe(2);
    expect(r.gemsSpent).toBe(200);
    expect(r.ownedItemIds).toEqual([]);
  });

  it('RN_loja_freeze_no_teto_retorna_STOCK_FULL', () => {
    const r = purchaseShopItem(
      profile({ streakFreezes: MAX_STREAK_FREEZES }),
      [],
      'streak_freeze',
      NOW
    );
    expect(r).toMatchObject({ ok: false, code: 'STOCK_FULL' });
  });

  it('RN_loja_saldo_insuficiente_por_1_gema_retorna_INSUFFICIENT_GEMS', () => {
    const r = purchaseShopItem(profile({ gems: 199 }), [], 'streak_freeze', NOW);
    expect(r).toMatchObject({ ok: false, code: 'INSUFFICIENT_GEMS' });
    if (!r.ok) expect(r.message).toMatch(/gemas/i);
  });

  it('RN_loja_tema_debita_adiciona_ao_inventario_e_nao_equipa_sozinho', () => {
    const r = purchaseShopItem(profile({ gems: 300 }), [], 'board_theme_emerald', NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.profile.gems).toBe(0);
    expect(r.ownedItemIds).toEqual(['board_theme_emerald']);
    expect(r.profile.equippedBoardTheme).toBe(DEFAULT_BOARD_THEME);
  });

  it('RN_loja_tema_ja_possuido_retorna_ALREADY_OWNED_sem_cobrar', () => {
    const r = purchaseShopItem(profile(), ['board_theme_emerald'], 'board_theme_emerald', NOW);
    expect(r).toMatchObject({ ok: false, code: 'ALREADY_OWNED' });
  });

  it('RN_loja_item_desconhecido_retorna_UNKNOWN_ITEM', () => {
    const r = purchaseShopItem(profile(), [], 'item_inexistente', NOW);
    expect(r).toMatchObject({ ok: false, code: 'UNKNOWN_ITEM' });
  });

  it('RN04_loja_recarga_enche_coracoes_e_zera_relogio_com_nowMs', () => {
    const r = purchaseShopItem(profile({ gems: 350, hearts: 1 }), [], 'heart_refill', NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.profile.hearts).toBe(MAX_HEARTS);
    expect(r.profile.heartsUpdatedAtMs).toBe(NOW);
    expect(r.profile.gems).toBe(0);
    expect(r.gemsSpent).toBe(350);
  });

  it('RN04_loja_recarga_com_coracoes_cheios_retorna_HEARTS_FULL', () => {
    const r = purchaseShopItem(profile({ hearts: MAX_HEARTS }), [], 'heart_refill', NOW);
    expect(r).toMatchObject({ ok: false, code: 'HEARTS_FULL' });
  });

  it('RN03_loja_recarga_para_premium_retorna_PREMIUM_UNLIMITED_mesmo_com_poucos_coracoes', () => {
    const r = purchaseShopItem(profile({ isPremium: true, hearts: 0 }), [], 'heart_refill', NOW);
    expect(r).toMatchObject({
      ok: false,
      code: 'PREMIUM_UNLIMITED',
      message: 'Premium já tem corações ilimitados.',
    });
  });

  it('RN_loja_recarga_pode_ser_comprada_repetidamente_nao_vira_ALREADY_OWNED', () => {
    const owned: ShopItemId[] = ['heart_refill'];
    const r = purchaseShopItem(profile({ hearts: 0 }), owned, 'heart_refill', NOW);
    expect(r.ok).toBe(true);
  });

  it('RN_loja_nao_muta_entradas_e_e_deterministica', () => {
    const p = Object.freeze(profile({ gems: 500 }));
    const owned = Object.freeze<ShopItemId[]>(['board_theme_emerald']);
    const a = purchaseShopItem(p, owned, 'board_theme_royal_night', NOW);
    const b = purchaseShopItem(p, owned, 'board_theme_royal_night', NOW);
    expect(a).toEqual(b);
    expect(p.gems).toBe(500);
    expect(owned).toEqual(['board_theme_emerald']);
    if (a.ok) expect(a.ownedItemIds).toEqual(['board_theme_emerald', 'board_theme_royal_night']);
  });
});

describe('shop-engine — equipBoardTheme', () => {
  it('RN_loja_tema_padrao_azure_slate_sempre_permitido', () => {
    const r = equipBoardTheme(
      profile({ equippedBoardTheme: 'board_theme_emerald' }),
      [],
      'azure_slate'
    );
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.profile.equippedBoardTheme).toBe('azure_slate');
  });

  it('RN_loja_equipar_tema_possuido_atualiza_perfil', () => {
    const r = equipBoardTheme(profile(), ['board_theme_classic_wood'], 'board_theme_classic_wood');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.profile.equippedBoardTheme).toBe('board_theme_classic_wood');
  });

  it('RN_loja_equipar_tema_nao_possuido_retorna_NOT_OWNED', () => {
    const r = equipBoardTheme(profile(), ['board_theme_emerald'], 'board_theme_royal_night');
    expect(r).toMatchObject({ ok: false, code: 'NOT_OWNED' });
  });

  it('RN_loja_equipar_tema_invalido_retorna_NOT_OWNED', () => {
    const r = equipBoardTheme(profile(), [], 'tema_fantasma');
    expect(r).toMatchObject({ ok: false, code: 'NOT_OWNED' });
  });
});

describe('shop-engine — recarga regenera antes de validar (I1)', () => {
  it('RN04_loja_recarga_cheia_so_depois_de_regenerar_nao_cobra', () => {
    // 4 corações, 5h depois (> 4h): o coração regenerou, já está cheio.
    const p = profile({ hearts: 4, heartsUpdatedAtMs: NOW - 5 * 60 * 60 * 1000, gems: 1000 });
    const r = purchaseShopItem(p, [], 'heart_refill', NOW);
    expect(r).toMatchObject({ ok: false, code: 'HEARTS_FULL' });
    expect(p.gems).toBe(1000);
  });

  it('RN04_loja_recarga_apos_regeneracao_parcial_cobra_e_enche', () => {
    const p = profile({ hearts: 1, heartsUpdatedAtMs: NOW - HEART_REFILL_INTERVAL_MS, gems: 400 });
    const r = purchaseShopItem(p, [], 'heart_refill', NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.profile.hearts).toBe(MAX_HEARTS);
    expect(r.profile.gems).toBe(50);
    expect(r.profile.heartsUpdatedAtMs).toBe(NOW);
    expect(r.gemsSpent).toBe(350);
  });

  it('RN04_loja_recarga_saldo_insuficiente_apos_regenerar_retorna_INSUFFICIENT_GEMS', () => {
    const r = purchaseShopItem(profile({ hearts: 0, gems: 349 }), [], 'heart_refill', NOW);
    expect(r).toMatchObject({ ok: false, code: 'INSUFFICIENT_GEMS' });
  });

  it('RN_loja_preco_da_recarga_e_unico_e_vem_do_hearts_engine', () => {
    const item = SHOP_CATALOG.find((i) => i.id === 'heart_refill');
    expect(item?.priceGems).toBe(DEFAULT_HEART_REFILL_COST_GEMS);
  });
});

describe('shop-engine — catálogo imutável', () => {
  it('RN_loja_catalogo_e_profundamente_congelado', () => {
    expect(Object.isFrozen(SHOP_CATALOG)).toBe(true);
    for (const item of SHOP_CATALOG) expect(Object.isFrozen(item)).toBe(true);
    expect(() => {
      (SHOP_CATALOG[0] as { priceGems: number }).priceGems = 1;
    }).toThrow(TypeError);
    expect(() => {
      (SHOP_CATALOG as unknown as ShopItemId[]).push('streak_freeze');
    }).toThrow(TypeError);
  });
});

describe('contratos — perfil e liga', () => {
  it('RN_liga_perfil_exige_leagueTier_valido_e_leagueWeekKey_nulo_ou_ISO', () => {
    expect(GamificationProfileSchema.safeParse(profile()).success).toBe(true);
    expect(
      GamificationProfileSchema.safeParse(profile({ leagueWeekKey: '2026-W49' })).success
    ).toBe(true);
    expect(GamificationProfileSchema.safeParse(profile({ leagueWeekKey: '2026-49' })).success).toBe(
      false
    );
    expect(GamificationProfileSchema.safeParse({ ...profile(), leagueTier: 'rei' }).success).toBe(
      false
    );
    expect(DEFAULT_LEAGUE_TIER).toBe('peao');
  });

  it('RN_liga_displayName_vazio_e_rejeitado_no_schema', () => {
    const entry = {
      userId: 'u1',
      displayName: '   ',
      weeklyXp: 0,
      updatedAtMs: 0,
      rank: 1,
      zone: 'safe',
      isCurrentUser: false,
    };
    expect(LeagueStandingEntrySchema.safeParse(entry).success).toBe(false);
    expect(LeagueStandingEntrySchema.safeParse({ ...entry, displayName: 'Ana' }).success).toBe(
      true
    );
  });
});

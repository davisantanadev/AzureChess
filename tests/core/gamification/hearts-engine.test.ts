import { describe, expect, it } from 'vitest';
import { MAX_HEARTS } from '@/contracts/gamification-schema';
import {
  HEART_REFILL_INTERVAL_MS as H4,
  awardPracticeHeart,
  computeRegeneratedHearts,
  consumeHeart,
  refillHeartsByGems,
  type HeartsState,
} from '@/core/gamification/hearts-engine';

const T0 = Date.UTC(2026, 11, 2, 12, 0, 0);
const HOUR = 60 * 60 * 1000;
const st = (over: Partial<HeartsState> = {}): HeartsState => ({
  hearts: 0,
  heartsUpdatedAtMs: T0,
  isPremium: false,
  gems: 1000,
  ...over,
});

describe('RN04 regeneração por tempo', () => {
  it('intervalo de recarga é 4h', () => {
    expect(H4).toBe(4 * HOUR);
  });

  it('RN04_antes_de_4h_nao_regenera_e_informa_tempo_restante', () => {
    const r = computeRegeneratedHearts(st(), T0 + 3 * HOUR);
    expect(r.regenerated).toBe(0);
    expect(r.state.hearts).toBe(0);
    expect(r.nextRefillInMs).toBe(HOUR);
  });

  it('RN04_apos_4h_regenera_1_coracao_de_0', () => {
    const r = computeRegeneratedHearts(st(), T0 + 4 * HOUR);
    expect(r.regenerated).toBe(1);
    expect(r.state.hearts).toBe(1);
    expect(r.state.heartsUpdatedAtMs).toBe(T0 + 4 * HOUR);
    expect(r.nextRefillInMs).toBe(4 * HOUR);
  });

  it('RN04_apos_8h_regenera_2_coracoes', () => {
    const r = computeRegeneratedHearts(st(), T0 + 8 * HOUR);
    expect(r.regenerated).toBe(2);
    expect(r.state.hearts).toBe(2);
  });

  it('RN04_residual_preservado_5h_da_1_coracao_e_1h_acumulada', () => {
    const r = computeRegeneratedHearts(st(), T0 + 5 * HOUR);
    expect(r.state.hearts).toBe(1);
    expect(r.state.heartsUpdatedAtMs).toBe(T0 + 4 * HOUR);
    expect(r.nextRefillInMs).toBe(3 * HOUR);
  });

  it('RN04_teto_em_MAX_HEARTS_zera_relogio_e_proximo_refill_nulo', () => {
    const now = T0 + 100 * HOUR;
    const r = computeRegeneratedHearts(st({ hearts: 3 }), now);
    expect(r.state.hearts).toBe(MAX_HEARTS);
    expect(r.regenerated).toBe(2);
    expect(r.state.heartsUpdatedAtMs).toBe(now);
    expect(r.nextRefillInMs).toBeNull();
  });

  it('RN04_ja_cheio_nao_regenera', () => {
    const r = computeRegeneratedHearts(st({ hearts: MAX_HEARTS }), T0 + 50 * HOUR);
    expect(r.regenerated).toBe(0);
    expect(r.nextRefillInMs).toBeNull();
  });

  it('RN03_premium_sempre_cheio', () => {
    const r = computeRegeneratedHearts(st({ isPremium: true, hearts: 1 }), T0);
    expect(r.state.hearts).toBe(MAX_HEARTS);
    expect(r.nextRefillInMs).toBeNull();
  });

  it('RN04_relogio_para_tras_nao_regenera_nem_quebra', () => {
    const s = st({ hearts: 2 });
    const r = computeRegeneratedHearts(s, T0 - 10 * HOUR);
    expect(r.regenerated).toBe(0);
    expect(r.state).toEqual(s);
    expect(r.nextRefillInMs).toBeGreaterThan(0);
    expect(Number.isFinite(r.nextRefillInMs)).toBe(true);
  });

  it('RN04_relogio_para_tras_com_parciais_inclui_o_deslocamento_no_proximo_refill', () => {
    const s = st({ hearts: 2, heartsUpdatedAtMs: T0 + 10 * HOUR });
    const r = computeRegeneratedHearts(s, T0);
    expect(r.regenerated).toBe(0);
    expect(r.state).toEqual(s);
    expect(r.nextRefillInMs).toBe(14 * HOUR);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -1])(
    'RN04_nowMs_invalido_%s_lanca_RangeError',
    (bad) => {
      expect(() => computeRegeneratedHearts(st(), bad)).toThrow(RangeError);
      expect(() => consumeHeart(st({ hearts: 3 }), bad)).toThrow(/nowMs/);
      expect(() => refillHeartsByGems(st(), bad)).toThrow(RangeError);
      expect(() => awardPracticeHeart(st(), bad)).toThrow(RangeError);
    }
  );

  it('nao_muta_o_estado_de_entrada', () => {
    const s = Object.freeze(st());
    expect(() => computeRegeneratedHearts(s, T0 + 9 * HOUR)).not.toThrow();
    expect(s.hearts).toBe(0);
  });
});

describe('RN03 consumo de coração', () => {
  it('RN03_consome_1_coracao', () => {
    const r = consumeHeart(st({ hearts: 3, heartsUpdatedAtMs: T0 }), T0 + HOUR);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.hearts).toBe(2);
      expect(r.nextRefillInMs).toBe(3 * HOUR);
    }
  });

  it('RN04_ao_sair_do_cheio_o_relogio_de_recarga_comeca_agora', () => {
    const now = T0 + 500 * HOUR;
    const r = consumeHeart(st({ hearts: MAX_HEARTS }), now);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.hearts).toBe(MAX_HEARTS - 1);
      expect(r.state.heartsUpdatedAtMs).toBe(now);
      expect(r.nextRefillInMs).toBe(4 * HOUR);
    }
  });

  it('RN04_consumir_saindo_do_cheio_com_relogio_para_tras_ancora_no_maior_instante', () => {
    const anchor = T0 + 10 * HOUR;
    const r = consumeHeart(st({ hearts: MAX_HEARTS, heartsUpdatedAtMs: anchor }), T0);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.hearts).toBe(MAX_HEARTS - 1);
      expect(r.state.heartsUpdatedAtMs).toBe(anchor);
      expect(r.nextRefillInMs).toBe(14 * HOUR);
    }
  });

  it('RN03_regenera_antes_de_consumir', () => {
    const r = consumeHeart(st({ hearts: 0 }), T0 + 4 * HOUR);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state.hearts).toBe(0);
  });

  it('RN03_sem_coracoes_retorna_NO_HEARTS', () => {
    expect(consumeHeart(st({ hearts: 0 }), T0 + HOUR)).toEqual({ ok: false, code: 'NO_HEARTS' });
  });

  it('RN03_premium_nao_consome', () => {
    const r = consumeHeart(st({ isPremium: true, hearts: 0 }), T0);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.hearts).toBe(MAX_HEARTS);
      expect(r.nextRefillInMs).toBeNull();
    }
  });
});

describe('RN04 recarga por gemas', () => {
  it('RN04_enche_ate_MAX_e_desconta_350_gemas', () => {
    const r = refillHeartsByGems(st({ hearts: 1, gems: 400 }), T0 + HOUR);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.hearts).toBe(MAX_HEARTS);
      expect(r.state.gems).toBe(50);
      expect(r.state.heartsUpdatedAtMs).toBe(T0 + HOUR);
    }
  });

  it('RN04_custo_configuravel', () => {
    const r = refillHeartsByGems(st({ hearts: 0, gems: 100 }), T0, 100);
    expect(r.ok && r.state.gems).toBe(0);
  });

  it('RN04_cheio_retorna_HEARTS_FULL_sem_cobrar', () => {
    expect(refillHeartsByGems(st({ hearts: MAX_HEARTS }), T0)).toEqual({
      ok: false,
      code: 'HEARTS_FULL',
    });
  });

  it('RN04_cheio_por_regeneracao_tambem_e_HEARTS_FULL', () => {
    const r = refillHeartsByGems(st({ hearts: 4 }), T0 + 4 * HOUR);
    expect(r).toEqual({ ok: false, code: 'HEARTS_FULL' });
  });

  it('RN04_gemas_insuficientes', () => {
    expect(refillHeartsByGems(st({ hearts: 0, gems: 349 }), T0 + HOUR)).toEqual({
      ok: false,
      code: 'INSUFFICIENT_GEMS',
    });
  });

  it('RN03_premium_nao_compra_recarga', () => {
    expect(refillHeartsByGems(st({ isPremium: true, hearts: 0 }), T0)).toEqual({
      ok: false,
      code: 'PREMIUM',
    });
  });

  it('RN04_custo_invalido_lanca_RangeError', () => {
    expect(() => refillHeartsByGems(st(), T0, 0)).toThrow(RangeError);
    expect(() => refillHeartsByGems(st(), T0, 1.5)).toThrow(RangeError);
  });
});

describe('RN04 prática de erros', () => {
  it('RN04_pratica_da_1_coracao_preservando_residual', () => {
    const r = awardPracticeHeart(st({ hearts: 1 }), T0 + 2 * HOUR);
    expect(r.awarded).toBe(true);
    expect(r.state.hearts).toBe(2);
    expect(r.state.heartsUpdatedAtMs).toBe(T0);
  });

  it('RN04_pratica_regenera_antes', () => {
    const r = awardPracticeHeart(st({ hearts: 0 }), T0 + 4 * HOUR);
    expect(r.state.hearts).toBe(2);
  });

  it('RN04_pratica_respeita_teto', () => {
    const r = awardPracticeHeart(st({ hearts: MAX_HEARTS }), T0 + HOUR);
    expect(r.awarded).toBe(false);
    expect(r.state.hearts).toBe(MAX_HEARTS);
  });

  it('RN04_pratica_que_enche_zera_relogio', () => {
    const r = awardPracticeHeart(st({ hearts: 4 }), T0 + HOUR);
    expect(r.state.hearts).toBe(MAX_HEARTS);
    expect(r.state.heartsUpdatedAtMs).toBe(T0 + HOUR);
  });
});

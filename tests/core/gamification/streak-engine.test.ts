import { describe, expect, it } from 'vitest';
import { DEFAULT_STREAK_TIMEZONE } from '@/contracts/gamification-schema';
import {
  applyDailyActivity,
  getEffectiveStreak,
  diffLocalDays,
  isValidTimeZone,
  toLocalDateKey,
  type StreakState,
} from '@/core/gamification/streak-engine';

const SP = 'America/Sao_Paulo';
const at = (iso: string) => Date.parse(iso);
const st = (over: Partial<StreakState> = {}): StreakState => ({
  streakCount: 0,
  streakLastActivityDate: null,
  streakTimezone: SP,
  streakFreezes: 0,
  ...over,
});

describe('RN05 data local por fuso IANA', () => {
  it('RN05_virada_de_meia_noite_SP_vs_UTC', () => {
    const ms = at('2026-12-02T02:30:00Z');
    expect(toLocalDateKey(ms, 'UTC')).toBe('2026-12-02');
    expect(toLocalDateKey(ms, SP)).toBe('2026-12-01');
  });

  it('RN05_SP_no_limite_exato_da_meia_noite_local', () => {
    expect(toLocalDateKey(at('2026-12-02T02:59:59Z'), SP)).toBe('2026-12-01');
    expect(toLocalDateKey(at('2026-12-02T03:00:00Z'), SP)).toBe('2026-12-02');
  });

  it('RN05_fuso_invalido_cai_no_padrao_sem_lancar', () => {
    const ms = at('2026-12-02T02:30:00Z');
    expect(toLocalDateKey(ms, 'Nao/Existe')).toBe(toLocalDateKey(ms, DEFAULT_STREAK_TIMEZONE));
    expect(toLocalDateKey(ms, '')).toBe('2026-12-01');
  });

  it('isValidTimeZone', () => {
    expect(isValidTimeZone('America/New_York')).toBe(true);
    expect(isValidTimeZone('Nao/Existe')).toBe(false);
    expect(isValidTimeZone('')).toBe(false);
  });

  it('RN05_DST_New_York_inicio_2026_03_08', () => {
    const tz = 'America/New_York';
    expect(toLocalDateKey(at('2026-03-08T04:59:59Z'), tz)).toBe('2026-03-07');
    expect(toLocalDateKey(at('2026-03-08T05:00:00Z'), tz)).toBe('2026-03-08');
    expect(toLocalDateKey(at('2026-03-09T03:59:59Z'), tz)).toBe('2026-03-08');
    expect(toLocalDateKey(at('2026-03-09T04:00:00Z'), tz)).toBe('2026-03-09');
  });

  it('RN05_DST_New_York_fim_2026_11_01_dia_de_25h', () => {
    const tz = 'America/New_York';
    expect(toLocalDateKey(at('2026-11-01T03:59:59Z'), tz)).toBe('2026-10-31');
    expect(toLocalDateKey(at('2026-11-01T04:00:00Z'), tz)).toBe('2026-11-01');
    expect(toLocalDateKey(at('2026-11-02T04:59:59Z'), tz)).toBe('2026-11-01');
    expect(toLocalDateKey(at('2026-11-02T05:00:00Z'), tz)).toBe('2026-11-02');
  });

  it('RN05_Lisbon_horario_de_verao', () => {
    const tz = 'Europe/Lisbon';
    expect(toLocalDateKey(at('2026-03-28T23:59:59Z'), tz)).toBe('2026-03-28');
    expect(toLocalDateKey(at('2026-03-29T00:00:00Z'), tz)).toBe('2026-03-29');
    // Verao (UTC+1): 23:30Z ja e o dia seguinte em Lisboa.
    expect(toLocalDateKey(at('2026-07-01T23:30:00Z'), tz)).toBe('2026-07-02');
    // Inverno (UTC+0): 23:30Z ainda e o mesmo dia.
    expect(toLocalDateKey(at('2026-12-01T23:30:00Z'), tz)).toBe('2026-12-01');
  });
});

describe('diffLocalDays', () => {
  it('conta dias civis', () => {
    expect(diffLocalDays('2026-12-01', '2026-12-01')).toBe(0);
    expect(diffLocalDays('2026-12-01', '2026-12-02')).toBe(1);
    expect(diffLocalDays('2026-12-31', '2027-01-01')).toBe(1);
    expect(diffLocalDays('2026-02-28', '2026-03-01')).toBe(1);
    expect(diffLocalDays('2028-02-28', '2028-03-01')).toBe(2);
    expect(diffLocalDays('2026-12-05', '2026-12-02')).toBe(-3);
  });

  it('sem_bug_de_DST_em_datas_de_troca', () => {
    expect(diffLocalDays('2026-03-07', '2026-03-09')).toBe(2);
    expect(diffLocalDays('2026-10-31', '2026-11-02')).toBe(2);
  });
});

describe('RN05/RN06 applyDailyActivity', () => {
  it('RN05_primeira_atividade_inicia_ofensiva_em_1', () => {
    const r = applyDailyActivity(st(), at('2026-12-02T15:00:00Z'));
    expect(r.state.streakCount).toBe(1);
    expect(r.state.streakLastActivityDate).toBe('2026-12-02');
    expect(r).toMatchObject({ extended: true, freezeConsumed: false, broken: false });
  });

  it('RN05_mesmo_dia_e_idempotente', () => {
    const s = st({ streakCount: 4, streakLastActivityDate: '2026-12-01' });
    const r = applyDailyActivity(s, at('2026-12-02T02:30:00Z')); // 01/12 em SP
    expect(r.state).toEqual(s);
    expect(r).toMatchObject({ extended: false, freezeConsumed: false, broken: false });
  });

  it('RN05_dia_seguinte_incrementa', () => {
    const s = st({ streakCount: 4, streakLastActivityDate: '2026-12-01' });
    const r = applyDailyActivity(s, at('2026-12-02T03:00:00Z')); // 02/12 em SP
    expect(r.state.streakCount).toBe(5);
    expect(r.state.streakLastActivityDate).toBe('2026-12-02');
    expect(r.extended).toBe(true);
  });

  it('RN05_mesmo_instante_UTC_mas_fuso_diferente_muda_o_resultado', () => {
    const s = st({ streakCount: 4, streakLastActivityDate: '2026-12-01' });
    const now = at('2026-12-02T02:30:00Z');
    expect(applyDailyActivity(s, now).extended).toBe(false);
    expect(applyDailyActivity({ ...s, streakTimezone: 'UTC' }, now).extended).toBe(true);
  });

  it('RN06_pulou_1_dia_com_freeze_consome_1_e_incrementa', () => {
    const s = st({ streakCount: 7, streakLastActivityDate: '2026-12-01', streakFreezes: 2 });
    const r = applyDailyActivity(s, at('2026-12-03T15:00:00Z'));
    expect(r.state.streakCount).toBe(8);
    expect(r.state.streakFreezes).toBe(1);
    expect(r.state.streakLastActivityDate).toBe('2026-12-03');
    expect(r).toMatchObject({ extended: true, freezeConsumed: true, broken: false });
  });

  it('RN06_pulou_1_dia_sem_freeze_quebra_para_1', () => {
    const s = st({ streakCount: 7, streakLastActivityDate: '2026-12-01' });
    const r = applyDailyActivity(s, at('2026-12-03T15:00:00Z'));
    expect(r.state.streakCount).toBe(1);
    expect(r.state.streakFreezes).toBe(0);
    expect(r.state.streakLastActivityDate).toBe('2026-12-03');
    expect(r).toMatchObject({ extended: false, freezeConsumed: false, broken: true });
  });

  it('RN06_pulou_2_dias_quebra_mesmo_com_2_freezes_e_nao_os_consome', () => {
    const s = st({ streakCount: 7, streakLastActivityDate: '2026-12-01', streakFreezes: 2 });
    const r = applyDailyActivity(s, at('2026-12-04T15:00:00Z'));
    expect(r.state.streakCount).toBe(1);
    expect(r.state.streakFreezes).toBe(2);
    expect(r.broken).toBe(true);
    expect(r.freezeConsumed).toBe(false);
  });

  it('RN05_relogio_ou_fuso_voltou_e_idempotente_e_nao_quebra', () => {
    const s = st({ streakCount: 4, streakLastActivityDate: '2026-12-05', streakFreezes: 1 });
    const r = applyDailyActivity(s, at('2026-12-02T15:00:00Z'));
    expect(r.state).toEqual(s);
    expect(r).toMatchObject({ extended: false, freezeConsumed: false, broken: false });
  });

  it('RN05_fuso_invalido_no_estado_usa_padrao', () => {
    const r = applyDailyActivity(st({ streakTimezone: 'Nao/Existe' }), at('2026-12-02T02:30:00Z'));
    expect(r.state.streakLastActivityDate).toBe('2026-12-01');
  });

  it('RN05_continua_na_troca_de_DST_New_York', () => {
    const s = st({
      streakTimezone: 'America/New_York',
      streakCount: 3,
      streakLastActivityDate: '2026-11-01',
    });
    const r = applyDailyActivity(s, at('2026-11-02T05:00:00Z'));
    expect(r.state.streakCount).toBe(4);
  });

  it('nao_muta_o_estado_de_entrada', () => {
    const s = Object.freeze(st({ streakCount: 1, streakLastActivityDate: '2026-12-01' }));
    expect(() => applyDailyActivity(s, at('2026-12-02T15:00:00Z'))).not.toThrow();
    expect(s.streakCount).toBe(1);
  });
});

describe('guardas de entrada (streak)', () => {
  it.each([Number.NaN, Number.POSITIVE_INFINITY, -1])(
    'nowMs_invalido_%s_lanca_RangeError',
    (bad) => {
      expect(() => applyDailyActivity(st(), bad)).toThrow(RangeError);
      expect(() => getEffectiveStreak(st(), bad)).toThrow(/nowMs/);
    }
  );
});

describe('RN05/RN06 getEffectiveStreak (leitura sem registrar atividade)', () => {
  const now = at('2026-12-10T15:00:00Z'); // 12:00 em SP
  const s = (last: string | null, over: Partial<StreakState> = {}) =>
    st({ streakCount: 7, streakLastActivityDate: last, ...over });

  it('sem_atividade_anterior_count_0_sem_risco', () => {
    expect(getEffectiveStreak(st(), now)).toEqual({
      count: 0,
      atRisk: false,
      wouldUseFreeze: false,
    });
  });
  it('diff_0_jogou_hoje_sem_risco', () => {
    expect(getEffectiveStreak(s('2026-12-10'), now)).toEqual({
      count: 7,
      atRisk: false,
      wouldUseFreeze: false,
    });
  });
  it('diff_1_em_risco', () => {
    expect(getEffectiveStreak(s('2026-12-09'), now)).toEqual({
      count: 7,
      atRisk: true,
      wouldUseFreeze: false,
    });
  });
  it('diff_2_com_freeze_mantem_e_marca_wouldUseFreeze', () => {
    expect(getEffectiveStreak(s('2026-12-08', { streakFreezes: 1 }), now)).toEqual({
      count: 7,
      atRisk: false,
      wouldUseFreeze: true,
    });
  });
  it('diff_2_sem_freeze_zera', () => {
    expect(getEffectiveStreak(s('2026-12-08'), now)).toEqual({
      count: 0,
      atRisk: false,
      wouldUseFreeze: false,
    });
  });
  it('diff_3_mesmo_com_freeze_zera', () => {
    expect(getEffectiveStreak(s('2026-12-07', { streakFreezes: 3 }), now).count).toBe(0);
  });
  it('diff_negativo_mantem_count_sem_risco', () => {
    expect(getEffectiveStreak(s('2026-12-12'), now)).toEqual({
      count: 7,
      atRisk: false,
      wouldUseFreeze: false,
    });
  });
  it('nao_muta_o_estado', () => {
    const state = Object.freeze(s('2026-12-08', { streakFreezes: 1 }));
    getEffectiveStreak(state, now);
    expect(state.streakFreezes).toBe(1);
  });
});

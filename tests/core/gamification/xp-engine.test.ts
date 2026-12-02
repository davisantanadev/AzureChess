import { describe, expect, it } from 'vitest';
import { computeLessonReward } from '../../../src/core/gamification/xp-engine';

const lesson = (accuracyPercent: number, alreadyCompleted = false) =>
  computeLessonReward({ mode: 'lesson', alreadyCompleted, accuracyPercent, passed: true });

describe('xp-engine — computeLessonReward', () => {
  it('RN_xp_primeira_conclusao_abaixo_de_80_rende_20xp_e_5_gemas', () => {
    expect(lesson(79)).toEqual({ xp: 20, gems: 5 });
    expect(lesson(0)).toEqual({ xp: 20, gems: 5 });
  });

  it('RN_xp_precisao_80_exato_soma_bonus_de_5', () => {
    expect(lesson(80)).toEqual({ xp: 25, gems: 5 });
    expect(lesson(99)).toEqual({ xp: 25, gems: 5 });
  });

  it('RN_xp_precisao_100_soma_os_dois_bonus_35xp', () => {
    expect(lesson(100)).toEqual({ xp: 35, gems: 5 });
  });

  it('RN_xp_pratica_de_licao_ja_concluida_rende_10xp_e_zero_gemas_independente_da_precisao', () => {
    expect(lesson(100, true)).toEqual({ xp: 10, gems: 0 });
    expect(lesson(0, true)).toEqual({ xp: 10, gems: 0 });
  });

  it('RN_xp_placement_aprovado_rende_50xp_e_20_gemas_fixos', () => {
    const base = { mode: 'placement', alreadyCompleted: false, passed: true } as const;
    expect(computeLessonReward({ ...base, accuracyPercent: 60 })).toEqual({ xp: 50, gems: 20 });
    expect(computeLessonReward({ ...base, accuracyPercent: 100 })).toEqual({ xp: 50, gems: 20 });
  });

  it('RN_xp_placement_reprovado_nao_rende_nada', () => {
    expect(
      computeLessonReward({
        mode: 'placement',
        alreadyCompleted: false,
        accuracyPercent: 40,
        passed: false,
      })
    ).toEqual({ xp: 0, gems: 0 });
  });

  it('RN_xp_licao_nao_aprovada_nao_rende_nada', () => {
    expect(
      computeLessonReward({
        mode: 'lesson',
        alreadyCompleted: false,
        accuracyPercent: 90,
        passed: false,
      })
    ).toEqual({ xp: 0, gems: 0 });
  });

  it.each([-1, 101, 80.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejeita accuracyPercent inválido (%s)',
    (accuracyPercent) => {
      expect(() => lesson(accuracyPercent)).toThrow(RangeError);
    }
  );
});

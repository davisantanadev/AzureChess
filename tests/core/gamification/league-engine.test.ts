import { describe, expect, it } from 'vitest';
import { COHORT_MAX_SIZE, IsoWeekKeySchema } from '@/contracts/gamification-schema';
import {
  getIsoWeekBounds,
  getIsoWeekKey,
  msUntilWeekEnd,
  rankCohortMembers,
  resolveWeeklyTierTransition,
  type CohortMemberInput,
} from '@/core/gamification/league-engine';

const utc = (y: number, m: number, d: number, h = 0, min = 0) => Date.UTC(y, m - 1, d, h, min);

function members(n: number, xpOf: (i: number) => number = (i) => 1000 - i): CohortMemberInput[] {
  return Array.from({ length: n }, (_, i) => ({
    userId: `u${String(i + 1).padStart(2, '0')}`,
    displayName: `Jogador ${i + 1}`,
    weeklyXp: xpOf(i),
    updatedAtMs: 1000 + i,
  }));
}

describe('getIsoWeekKey (semana ISO-8601 em UTC)', () => {
  it.each([
    [utc(2026, 12, 2), '2026-W49'],
    [utc(2026, 12, 31), '2026-W53'],
    [utc(2027, 1, 1), '2026-W53'],
    [utc(2027, 1, 3, 23, 59), '2026-W53'],
    [utc(2027, 1, 4), '2027-W01'],
    [utc(2020, 12, 31), '2020-W53'],
    [utc(2021, 1, 3), '2020-W53'],
    [utc(2021, 1, 4), '2021-W01'],
    [utc(2024, 12, 30), '2025-W01'],
  ])('RN_liga_semana_iso %#: %d -> %s', (ms, expected) => {
    expect(getIsoWeekKey(ms)).toBe(expected);
    expect(IsoWeekKeySchema.safeParse(expected).success).toBe(true);
  });

  it('domingo 23:59:59.999 UTC ainda pertence a semana anterior; segunda 00:00 inicia a nova', () => {
    expect(getIsoWeekKey(utc(2026, 12, 6, 23, 59) + 59_999)).toBe('2026-W49');
    expect(getIsoWeekKey(utc(2026, 12, 7))).toBe('2026-W50');
  });

  it('rejeita instante invalido', () => {
    expect(() => getIsoWeekKey(Number.NaN)).toThrow(/nowMs/);
  });
});

describe('getIsoWeekBounds / msUntilWeekEnd', () => {
  it('inicio e segunda 00:00 UTC e fim e a segunda seguinte', () => {
    const { startMs, endMs } = getIsoWeekBounds(utc(2026, 12, 2, 15, 30));
    expect(startMs).toBe(utc(2026, 11, 30));
    expect(endMs).toBe(utc(2026, 12, 7));
  });

  it('segunda 00:00 exata comeca a propria semana', () => {
    const { startMs, endMs } = getIsoWeekBounds(utc(2026, 12, 7));
    expect(startMs).toBe(utc(2026, 12, 7));
    expect(endMs).toBe(utc(2026, 12, 14));
  });

  it('semana virando o ano termina em segunda 2027-01-04', () => {
    expect(getIsoWeekBounds(utc(2026, 12, 31)).endMs).toBe(utc(2027, 1, 4));
  });

  it('msUntilWeekEnd e a distancia ate o fim e nunca e zero', () => {
    expect(msUntilWeekEnd(utc(2026, 12, 6, 23))).toBe(3_600_000);
    expect(msUntilWeekEnd(utc(2026, 12, 7))).toBe(7 * 24 * 3_600_000);
  });
});

describe('rankCohortMembers: ordenacao e desempates', () => {
  it('RN_liga_ordena_por_xp_desc', () => {
    const r = rankCohortMembers(
      [
        { userId: 'a', displayName: 'A', weeklyXp: 10, updatedAtMs: 1 },
        { userId: 'b', displayName: 'B', weeklyXp: 30, updatedAtMs: 1 },
        { userId: 'c', displayName: 'C', weeklyXp: 20, updatedAtMs: 1 },
      ],
      'a',
      'cavalo'
    );
    expect(r.map((e) => e.userId)).toEqual(['b', 'c', 'a']);
    expect(r.map((e) => e.rank)).toEqual([1, 2, 3]);
  });

  it('RN_liga_empate_xp_quem_chegou_antes_fica_a_frente', () => {
    const r = rankCohortMembers(
      [
        { userId: 'a', displayName: 'A', weeklyXp: 50, updatedAtMs: 900 },
        { userId: 'b', displayName: 'B', weeklyXp: 50, updatedAtMs: 100 },
      ],
      'a',
      'cavalo'
    );
    expect(r.map((e) => e.userId)).toEqual(['b', 'a']);
  });

  it('RN_liga_empate_total_desempata_por_userId_asc', () => {
    const r = rankCohortMembers(
      [
        { userId: 'z', displayName: 'Z', weeklyXp: 50, updatedAtMs: 100 },
        { userId: 'm', displayName: 'M', weeklyXp: 50, updatedAtMs: 100 },
      ],
      'z',
      'cavalo'
    );
    expect(r.map((e) => e.userId)).toEqual(['m', 'z']);
  });

  it('marca isCurrentUser so no usuario atual e nao muta a entrada', () => {
    const input = members(3);
    const snapshot = JSON.parse(JSON.stringify(input));
    const r = rankCohortMembers(input, 'u02', 'cavalo');
    expect(r.filter((e) => e.isCurrentUser).map((e) => e.userId)).toEqual(['u02']);
    expect(input).toEqual(snapshot);
  });

  it('coorte vazia devolve lista vazia', () => {
    expect(rankCohortMembers([], 'x', 'peao')).toEqual([]);
  });
});

describe('rankCohortMembers: zonas', () => {
  const zones = (
    n: number,
    tier: Parameters<typeof rankCohortMembers>[2],
    xp?: (i: number) => number
  ) => rankCohortMembers(members(n, xp), 'u01', tier).map((e) => e.zone);

  it('RN_liga_coorte_30: top 5 promocao, bottom 5 rebaixamento, resto seguro', () => {
    const z = zones(30, 'cavalo');
    expect(z.slice(0, 5)).toEqual(Array(5).fill('promotion'));
    expect(z.slice(5, 25)).toEqual(Array(20).fill('safe'));
    expect(z.slice(25)).toEqual(Array(5).fill('demotion'));
  });

  it('RN_liga_coorte_12: 5 promocao, 2 seguros, 5 rebaixamento', () => {
    const z = zones(12, 'cavalo');
    expect(z.filter((x) => x === 'promotion')).toHaveLength(5);
    expect(z.filter((x) => x === 'safe')).toHaveLength(2);
    expect(z.slice(7)).toEqual(Array(5).fill('demotion'));
  });

  it('RN_liga_coorte_10: sem seguros, sem sobreposicao', () => {
    const z = zones(10, 'cavalo');
    expect(z).toEqual([...Array(5).fill('promotion'), ...Array(5).fill('demotion')]);
  });

  it('RN_liga_coorte_7: promocao tem prioridade; so posicoes 6 e 7 rebaixam', () => {
    const z = zones(7, 'cavalo');
    expect(z).toEqual([...Array(5).fill('promotion'), 'demotion', 'demotion']);
  });

  it('RN_liga_coorte_3: com n <= 5 ninguem e rebaixado', () => {
    expect(zones(3, 'cavalo')).toEqual(['promotion', 'promotion', 'promotion']);
    expect(zones(5, 'cavalo')).toEqual(Array(5).fill('promotion'));
  });

  it('RN_liga_xp_zero_nao_e_promovido (no top 5 nao e rebaixado: fica safe)', () => {
    const z = zones(8, 'cavalo', (i) => (i < 2 ? 100 - i : 0));
    expect(z.slice(0, 2)).toEqual(['promotion', 'promotion']);
    expect(z.slice(2, 5)).toEqual(['safe', 'safe', 'safe']);
    expect(z.slice(5)).toEqual(['demotion', 'demotion', 'demotion']);
  });

  it('RN_liga_peao_nao_rebaixa', () => {
    const z = zones(30, 'peao');
    expect(z).not.toContain('demotion');
    expect(z.slice(0, 5)).toEqual(Array(5).fill('promotion'));
  });

  it('RN_liga_grande_mestre_nao_promove', () => {
    const z = zones(30, 'grande_mestre');
    expect(z).not.toContain('promotion');
    expect(z.slice(25)).toEqual(Array(5).fill('demotion'));
    expect(z.slice(0, 25)).toEqual(Array(25).fill('safe'));
  });
});

describe('rankCohortMembers: entradas invalidas', () => {
  it('rejeita mais de COHORT_MAX_SIZE entradas', () => {
    expect(() => rankCohortMembers(members(COHORT_MAX_SIZE + 1), 'u01', 'peao')).toThrow(
      /no máximo 30/
    );
  });

  it('rejeita userId duplicado citando o id', () => {
    const input = members(3);
    input[2] = { userId: 'u01', displayName: 'Dup', weeklyXp: 1, updatedAtMs: 1 };
    expect(() => rankCohortMembers(input, 'u01', 'peao')).toThrow(/duplicado.*u01/);
  });

  it('rejeita weeklyXp negativo ou fracionario', () => {
    expect(() =>
      rankCohortMembers(
        [{ userId: 'a', displayName: 'A', weeklyXp: -1, updatedAtMs: 1 }],
        'a',
        'peao'
      )
    ).toThrow(/weeklyXp/);
    expect(() =>
      rankCohortMembers(
        [{ userId: 'a', displayName: 'A', weeklyXp: 1.5, updatedAtMs: 1 }],
        'a',
        'peao'
      )
    ).toThrow(/weeklyXp/);
  });
});

describe('resolveWeeklyTierTransition', () => {
  it('promocao sobe um tier, rebaixamento desce um, seguro mantem', () => {
    expect(resolveWeeklyTierTransition('cavalo', 'promotion')).toBe('bispo');
    expect(resolveWeeklyTierTransition('cavalo', 'demotion')).toBe('peao');
    expect(resolveWeeklyTierTransition('cavalo', 'safe')).toBe('cavalo');
    expect(resolveWeeklyTierTransition('dama', 'promotion')).toBe('grande_mestre');
  });

  it('limites: peao nao desce e grande mestre nao sobe', () => {
    expect(resolveWeeklyTierTransition('peao', 'demotion')).toBe('peao');
    expect(resolveWeeklyTierTransition('grande_mestre', 'promotion')).toBe('grande_mestre');
  });
});

describe('rankCohortMembers: displayName', () => {
  it.each(['', '   ', '\t\n'])('rejeita displayName vazio/so espacos (%j)', (name) => {
    const list = members(3);
    list[1] = { ...list[1]!, displayName: name };
    expect(() => rankCohortMembers(list, 'u01', 'peao')).toThrow(/displayName/);
  });
});

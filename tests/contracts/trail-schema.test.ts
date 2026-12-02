import { describe, expect, it } from 'vitest';
import {
  EloRangeSchema,
  TrailProgressSnapshotSchema,
  validateTrailCatalog,
} from '@/contracts/trail-schema';

function makeLesson(id: string, unit: string, section: string, order: number) {
  return {
    lesson_id: id,
    unit_id: unit,
    section_id: section,
    order,
    title: 'Lição',
    subtitle: 'Sub',
    estimated_minutes: 3,
    tutor_id: 'pipo',
    exercise_ids: ['ex_1'],
  };
}

function makeSection(overrides: Record<string, unknown> = {}) {
  return {
    section_id: 'sec_01',
    section_number: 1,
    title: 'Fundamentos',
    elo_range: { min: 0, max: 400 },
    tutor_id: 'pipo',
    units: [
      {
        unit_id: 'u_01',
        section_id: 'sec_01',
        order: 1,
        title: 'Peças',
        description: 'Aprenda as peças',
        elo_range: { min: 0, max: 200 },
        tutor_id: 'pipo',
        lessons: [makeLesson('l_01', 'u_01', 'sec_01', 1)],
      },
    ],
    ...overrides,
  };
}

type Mutable = ReturnType<typeof makeSection>;

function section2(placement?: unknown): Mutable {
  return makeSection({
    section_id: 'sec_02',
    section_number: 2,
    ...(placement === undefined ? {} : { placement_test: placement }),
    units: [
      {
        unit_id: 'u_02',
        section_id: 'sec_02',
        order: 1,
        title: 'x',
        description: 'x',
        elo_range: { min: 0, max: 10 },
        tutor_id: 'mina',
        lessons: [makeLesson('l_02', 'u_02', 'sec_02', 1)],
      },
    ],
  });
}

describe('trail-schema', () => {
  it('catálogo válido é aceito', () => {
    expect(validateTrailCatalog([makeSection()]).ok).toBe(true);
  });

  it('EloRange exige max > min', () => {
    expect(EloRangeSchema.safeParse({ min: 500, max: 500 }).success).toBe(false);
    expect(EloRangeSchema.safeParse({ min: 0, max: 1 }).success).toBe(true);
  });

  it('rejeita tutor desconhecido com mensagem em pt-BR', () => {
    const result = validateTrailCatalog([makeSection({ tutor_id: 'zeca' })]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join(' ')).toMatch(/[Tt]utor/);
  });

  it('rejeita section_id fora de sec_01..sec_06', () => {
    expect(validateTrailCatalog([makeSection({ section_id: 'sec_07' })]).ok).toBe(false);
  });

  it('rejeita section_number incoerente com section_id', () => {
    expect(validateTrailCatalog([makeSection({ section_number: 2 })]).ok).toBe(false);
  });

  it('rejeita unit.section_id diferente da seção pai', () => {
    const s = makeSection();
    s.units[0]!.section_id = 'sec_02';
    expect(validateTrailCatalog([s]).ok).toBe(false);
  });

  it('rejeita lesson.unit_id diferente da unidade pai', () => {
    const s = makeSection();
    s.units[0]!.lessons[0]!.unit_id = 'u_99';
    expect(validateTrailCatalog([s]).ok).toBe(false);
  });

  it('rejeita lesson.section_id diferente da seção pai', () => {
    const s = makeSection();
    s.units[0]!.lessons[0]!.section_id = 'sec_02';
    expect(validateTrailCatalog([s]).ok).toBe(false);
  });

  it('rejeita lesson_id duplicado', () => {
    const s = makeSection();
    s.units[0]!.lessons.push(makeLesson('l_01', 'u_01', 'sec_01', 2));
    const result = validateTrailCatalog([s]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join(' ')).toContain('l_01');
  });

  it('rejeita order repetido dentro do pai', () => {
    const s = makeSection();
    s.units[0]!.lessons.push(makeLesson('l_02', 'u_01', 'sec_01', 1));
    expect(validateTrailCatalog([s]).ok).toBe(false);
  });

  it('rejeita section_id duplicado', () => {
    expect(validateTrailCatalog([makeSection(), makeSection()]).ok).toBe(false);
  });

  it('rejeita test_id duplicado entre seções', () => {
    const placement = { test_id: 't1', min_accuracy_percent: 80, exercise_ids: ['e'] };
    const a = makeSection({ placement_test: placement });
    expect(validateTrailCatalog([a, section2(placement)]).ok).toBe(false);
    expect(validateTrailCatalog([a, section2({ ...placement, test_id: 't2' })]).ok).toBe(true);
  });

  it('rejeita lição sem exercícios e precisão do placement fora de 0..100', () => {
    const s = makeSection();
    s.units[0]!.lessons[0]!.exercise_ids = [];
    expect(validateTrailCatalog([s]).ok).toBe(false);
    const p = makeSection({
      placement_test: { test_id: 't', min_accuracy_percent: 101, exercise_ids: ['e'] },
    });
    expect(validateTrailCatalog([p]).ok).toBe(false);
  });

  it('entrada que não é array retorna erro', () => {
    expect(validateTrailCatalog({}).ok).toBe(false);
  });

  it('snapshot: aceita válido e rejeita versão/precisão inválidas', () => {
    const ok = {
      version: 1,
      completedLessonIds: [],
      skippedUnitIds: [],
      lessonBestAccuracy: { a: 100 },
    };
    expect(TrailProgressSnapshotSchema.safeParse(ok).success).toBe(true);
    expect(TrailProgressSnapshotSchema.safeParse({ ...ok, version: 2 }).success).toBe(false);
    expect(
      TrailProgressSnapshotSchema.safeParse({ ...ok, lessonBestAccuracy: { a: 101 } }).success
    ).toBe(false);
  });

  it('rejeita exercise_ids duplicados dentro de uma lição', () => {
    const s = makeSection();
    s.units[0]!.lessons[0]!.exercise_ids = ['ex_1', 'ex_2', 'ex_1'];
    const result = validateTrailCatalog([s]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(' ')).toContain('l_01');
      expect(result.errors.join(' ')).toContain('ex_1');
    }
  });

  it('rejeita exercise_ids duplicados dentro do placement_test', () => {
    const placement = { test_id: 't1', min_accuracy_percent: 80, exercise_ids: ['p_1', 'p_1'] };
    const result = validateTrailCatalog([makeSection({ placement_test: placement })]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(' ')).toContain('t1');
      expect(result.errors.join(' ')).toContain('p_1');
    }
  });
});

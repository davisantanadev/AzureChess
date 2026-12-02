import { describe, expect, it } from 'vitest';
import type { SectionDefinition } from '@/contracts/trail-schema';
import {
  applyPlacementTestResult,
  completeLesson,
  computeLessonStatuses,
  createEmptyTrailProgress,
} from '@/core/curriculum/trail-progress';

function lesson(id: string, unit: string, section: string, order: number) {
  return {
    lesson_id: id,
    unit_id: unit,
    section_id: section,
    order,
    title: id,
    subtitle: id,
    estimated_minutes: 2,
    tutor_id: 'pipo' as const,
    exercise_ids: ['e'],
  };
}

function unit(id: string, section: string, order: number, lessons: string[]) {
  return {
    unit_id: id,
    section_id: section,
    order,
    title: id,
    description: id,
    elo_range: { min: 0, max: 100 },
    tutor_id: 'pipo' as const,
    lessons: lessons.map((l, i) => lesson(l, id, section, i + 1)),
  };
}

// Declarado fora de ordem de propósito para testar o achatamento.
const sections: SectionDefinition[] = [
  {
    section_id: 'sec_02',
    section_number: 2,
    title: 'S2',
    elo_range: { min: 400, max: 800 },
    tutor_id: 'mina',
    placement_test: { test_id: 't2', min_accuracy_percent: 80, exercise_ids: ['e'] },
    units: [unit('u3', 'sec_02', 1, ['l5', 'l6'])],
  },
  {
    section_id: 'sec_01',
    section_number: 1,
    title: 'S1',
    elo_range: { min: 0, max: 400 },
    tutor_id: 'pipo',
    units: [unit('u2', 'sec_01', 2, ['l3', 'l4']), unit('u1', 'sec_01', 1, ['l1', 'l2'])],
  },
];

describe('trail-progress', () => {
  it('RN07: só a primeira lição nasce disponível', () => {
    const st = computeLessonStatuses(sections, createEmptyTrailProgress());
    expect(st).toEqual({
      l1: 'available',
      l2: 'locked',
      l3: 'locked',
      l4: 'locked',
      l5: 'locked',
      l6: 'locked',
    });
  });

  it('RN07: concluir lição desbloqueia somente a próxima (atravessa unidade)', () => {
    let p = createEmptyTrailProgress();
    p = completeLesson(p, 'l1', 90);
    expect(computeLessonStatuses(sections, p)).toMatchObject({
      l1: 'completed',
      l2: 'available',
      l3: 'locked',
    });
    p = completeLesson(p, 'l2', 70);
    expect(computeLessonStatuses(sections, p)).toMatchObject({
      l2: 'completed',
      l3: 'available',
      l4: 'locked',
    });
  });

  it('RN07: completed vence skipped', () => {
    const p = { ...createEmptyTrailProgress(), completedLessonIds: ['l1'], skippedUnitIds: ['u1'] };
    const st = computeLessonStatuses(sections, p);
    expect(st.l1).toBe('completed');
    expect(st.l2).toBe('skipped');
  });

  it('completeLesson não duplica, guarda a melhor precisão e última lição, sem mutar', () => {
    const p0 = createEmptyTrailProgress();
    const p1 = completeLesson(p0, 'l1', 90);
    const p2 = completeLesson(p1, 'l1', 60);
    expect(p2.completedLessonIds).toEqual(['l1']);
    expect(p2.lessonBestAccuracy.l1).toBe(90);
    expect(p2.lastPlayedLessonId).toBe('l1');
    expect(completeLesson(p2, 'l1', 100).lessonBestAccuracy.l1).toBe(100);
    expect(p0.completedLessonIds).toEqual([]);
    expect(p1.completedLessonIds).toEqual(['l1']);
  });

  it('completeLesson valida precisão 0..100 inteira', () => {
    const p = createEmptyTrailProgress();
    expect(() => completeLesson(p, 'l1', 101)).toThrow(/precisão/i);
    expect(() => completeLesson(p, 'l1', -1)).toThrow();
    expect(() => completeLesson(p, 'l1', 50.5)).toThrow();
    expect(completeLesson(p, 'l1', 0).lessonBestAccuracy.l1).toBe(0);
  });

  it('RN08: passar no placement da seção 2 pula seção 1 e libera 1ª lição da seção 2', () => {
    const p = applyPlacementTestResult(createEmptyTrailProgress(), sections, 'sec_02', true);
    expect([...p.skippedUnitIds].sort()).toEqual(['u1', 'u2']);
    expect(computeLessonStatuses(sections, p)).toEqual({
      l1: 'skipped',
      l2: 'skipped',
      l3: 'skipped',
      l4: 'skipped',
      l5: 'available',
      l6: 'locked',
    });
  });

  it('RN08: placement reprovado devolve a mesma referência', () => {
    const p = createEmptyTrailProgress();
    expect(applyPlacementTestResult(p, sections, 'sec_02', false)).toBe(p);
  });

  it('RN08: não duplica unidades puladas e não muta', () => {
    const p0 = { ...createEmptyTrailProgress(), skippedUnitIds: ['u1'] };
    const p1 = applyPlacementTestResult(p0, sections, 'sec_02', true);
    expect([...p1.skippedUnitIds].sort()).toEqual(['u1', 'u2']);
    expect(p0.skippedUnitIds).toEqual(['u1']);
  });

  it('RN08: seção alvo inexistente lança erro descritivo', () => {
    expect(() =>
      applyPlacementTestResult(createEmptyTrailProgress(), sections, 'sec_05', true)
    ).toThrow(/sec_05/);
  });

  it('RN08: seção alvo sem placement_test lança erro descritivo', () => {
    expect(() =>
      applyPlacementTestResult(createEmptyTrailProgress(), sections, 'sec_01', true)
    ).toThrow(/sec_01.*placement/i);
  });

  it('RN08: alvo sec_01 (com placement_test) aprovado não pula nada', () => {
    const withTest: SectionDefinition[] = sections.map((s) =>
      s.section_id === 'sec_01'
        ? { ...s, placement_test: { test_id: 't1', min_accuracy_percent: 80, exercise_ids: ['e'] } }
        : s
    );
    const p0 = createEmptyTrailProgress();
    const p1 = applyPlacementTestResult(p0, withTest, 'sec_01', true);
    expect(p1).toEqual(p0);
    expect(p1.skippedUnitIds).toEqual([]);
  });
});

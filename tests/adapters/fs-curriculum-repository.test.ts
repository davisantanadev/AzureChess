import { describe, expect, it } from 'vitest';
import {
  getLessonPlayerData,
  getPlacementPlayerData,
  listLessonIds,
  listPlacementSectionIds,
  loadExercisesById,
  loadTrailCatalog,
} from '@/adapters/content/fs-curriculum-repository';

describe('fs-curriculum-repository (conteúdo real)', () => {
  it('carrega o catálogo ordenado por section_number', () => {
    expect(loadTrailCatalog().map((s) => s.section_id)).toEqual(['sec_01', 'sec_02']);
  });

  it('indexa exercícios por id', () => {
    expect(loadExercisesById().get('ex_l01_01')?.lesson_id).toBe('lesson_01');
  });

  it('monta a lição na ordem de exercise_ids com tutor nomeado', () => {
    const data = getLessonPlayerData('lesson_01');
    const lesson = loadTrailCatalog()
      .flatMap((s) => s.units)
      .flatMap((u) => u.lessons)
      .find((l) => l.lesson_id === 'lesson_01')!;
    expect(data).not.toBeNull();
    expect(data?.mode).toBe('lesson');
    expect(data?.activityId).toBe('lesson_01');
    expect(data?.sectionId).toBe('sec_01');
    expect(data?.title).toBe(lesson.title);
    expect(data?.subtitle).toBe(lesson.subtitle);
    expect(data?.tutor).toEqual({ id: 'pipo', name: 'Pipo, o Escudeiro' });
    expect(data?.exercises.map((e) => e.exercise_id)).toEqual(lesson.exercise_ids);
    expect(data?.sections).toHaveLength(2);
    expect(data?.exitHref).toBe('/aprender');
  });

  it('retorna null para lição inexistente', () => {
    expect(getLessonPlayerData('lesson_999')).toBeNull();
  });

  it('monta o nivelamento da sec_02', () => {
    const data = getPlacementPlayerData('sec_02');
    expect(data?.mode).toBe('placement');
    expect(data?.activityId).toBe('placement_sec_02');
    expect(data?.exercises).toHaveLength(5);
    expect(data?.minAccuracyPercent).toBe(80);
    expect(data?.tutor.name).toBe('Mina Centelha');
    expect(data?.title).toBe('Teste de Nivelamento — Fundamentos Táticos e Sobrevivência');
  });

  it('retorna null para seção sem placement ou inexistente', () => {
    expect(getPlacementPlayerData('sec_01')).toBeNull();
    expect(getPlacementPlayerData('sec_99')).toBeNull();
  });

  it('lista ids para generateStaticParams', () => {
    expect(listLessonIds()).toHaveLength(12);
    expect(listPlacementSectionIds()).toEqual(['sec_02']);
  });
});

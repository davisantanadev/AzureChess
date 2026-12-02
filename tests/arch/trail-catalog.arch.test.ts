import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { validateTrailCatalog, type Exercise, type SectionDefinition } from '@/contracts';
import { createLessonSession, validateExerciseIntegrity } from '@/core';

type ExerciseEntry = { exercise: Exercise; file: string };
type ExerciseIndex = Map<string, ExerciseEntry>;
type ExerciseGroup = {
  kind: 'lição' | 'teste';
  id: string;
  sectionId: string;
  tutorId: string;
  exerciseIds: string[];
  minAccuracyPercent?: number;
};

const CURRICULUM_ROOT = resolve(process.cwd(), 'content/curriculum');
const TRAIL_ROOT = resolve(process.cwd(), 'content/trail');
const EXPECTED_TUTOR_BY_SECTION: Record<string, string> = { sec_01: 'pipo', sec_02: 'mina' };

function collectJsonFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectJsonFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      files.push(fullPath);
    }
  }

  return files;
}

function rel(filePath: string): string {
  return relative(process.cwd(), filePath).replaceAll('\\', '/');
}

function loadExercises(): ExerciseIndex {
  const index: ExerciseIndex = new Map();
  for (const filePath of collectJsonFiles(CURRICULUM_ROOT)) {
    const result = validateExerciseIntegrity(JSON.parse(readFileSync(filePath, 'utf-8')));
    if (result.ok) {
      index.set(result.exercise.exercise_id, { exercise: result.exercise, file: rel(filePath) });
    }
  }
  return index;
}

function loadRawTrail(): unknown[] {
  return collectJsonFiles(TRAIL_ROOT).map((f) => JSON.parse(readFileSync(f, 'utf-8')) as unknown);
}

function collectGroups(sections: SectionDefinition[]): ExerciseGroup[] {
  const groups: ExerciseGroup[] = [];
  for (const section of sections) {
    if (section.placement_test) {
      groups.push({
        kind: 'teste',
        id: section.placement_test.test_id,
        sectionId: section.section_id,
        tutorId: section.tutor_id,
        exerciseIds: section.placement_test.exercise_ids,
        minAccuracyPercent: section.placement_test.min_accuracy_percent,
      });
    }
    for (const unit of section.units) {
      for (const lesson of unit.lessons) {
        groups.push({
          kind: 'lição',
          id: lesson.lesson_id,
          sectionId: section.section_id,
          tutorId: lesson.tutor_id,
          exerciseIds: lesson.exercise_ids,
        });
      }
    }
  }
  return groups;
}

/** Verifica o catálogo contra os exercícios do disco; retorna a lista de violações (vazia = ok). */
function checkCatalog(sections: SectionDefinition[], exercises: ExerciseIndex): string[] {
  const errors: string[] = [];
  const referenced = new Map<string, string[]>();

  for (const group of collectGroups(sections)) {
    const label = `${group.kind} "${group.id}"`;
    const resolved: Exercise[] = [];

    for (const exerciseId of group.exerciseIds) {
      referenced.set(exerciseId, [...(referenced.get(exerciseId) ?? []), group.id]);
      const entry = exercises.get(exerciseId);
      if (!entry) {
        errors.push(`${label}: exercise_id "${exerciseId}" não existe em content/curriculum.`);
        continue;
      }
      resolved.push(entry.exercise);
      if (entry.exercise.lesson_id !== group.id) {
        errors.push(
          `${label}: exercício "${exerciseId}" (${entry.file}) tem lesson_id "${entry.exercise.lesson_id}", esperado "${group.id}".`
        );
      }
    }

    if (group.kind === 'lição' && group.exerciseIds.length < 3) {
      errors.push(`${label}: tem ${group.exerciseIds.length} exercícios, mínimo 3.`);
    }

    const expectedTutor = EXPECTED_TUTOR_BY_SECTION[group.sectionId];
    if (group.kind === 'lição' && expectedTutor !== undefined && group.tutorId !== expectedTutor) {
      errors.push(`${label}: tutor_id "${group.tutorId}", esperado "${expectedTutor}".`);
    }

    if (resolved.length === group.exerciseIds.length && resolved.length > 0) {
      try {
        createLessonSession(
          resolved,
          group.kind === 'teste'
            ? { mode: 'placement', minAccuracyPercent: group.minAccuracyPercent }
            : { mode: 'lesson' }
        );
      } catch (error) {
        errors.push(`${label}: não abre sessão (${(error as Error).message}).`);
      }
    }
  }

  for (const [exerciseId, entry] of exercises) {
    if (!entry.file.startsWith('content/curriculum/sec_')) continue;
    const users = referenced.get(exerciseId) ?? [];
    if (users.length !== 1) {
      errors.push(
        `${entry.file}: exercício "${exerciseId}" referenciado ${users.length} vez(es) (${users.join(', ') || 'nenhuma'}), esperado exatamente 1.`
      );
    }
  }

  return errors;
}

function parseCatalog(): SectionDefinition[] {
  const result = validateTrailCatalog(loadRawTrail());
  if (!result.ok) throw new Error(result.errors.join(' | '));
  return result.sections;
}

describe('Fitness Function — Catálogo da Trilha (FF-03)', () => {
  it('1. content/trail/*.json existe e passa em validateTrailCatalog', () => {
    expect(collectJsonFiles(TRAIL_ROOT).length).toBeGreaterThan(0);
    const result = validateTrailCatalog(loadRawTrail());
    expect(result.ok ? [] : result.errors).toEqual([]);
  });

  it('2-6. referências, lesson_id, cobertura única, >=3 exercícios, sessão abre e tutor por seção', () => {
    expect(checkCatalog(parseCatalog(), loadExercises())).toEqual([]);
  });

  it('detecta violações injetadas em memória (prova que o teste morde)', () => {
    const exercises = loadExercises();
    const sections = structuredClone(parseCatalog());
    const sec01 = sections.find((s) => s.section_id === 'sec_01');
    expect(sec01).toBeDefined();
    const lesson = sec01!.units[0]!.lessons[0]!;

    lesson.exercise_ids = [...lesson.exercise_ids, 'ex_inexistente_999'];
    lesson.tutor_id = 'mina';
    const second = sec01!.units[0]!.lessons[1]!;
    second.exercise_ids = second.exercise_ids.slice(0, 2);

    const errors = checkCatalog(sections, exercises);
    expect(errors.some((e) => e.includes('ex_inexistente_999'))).toBe(true);
    expect(errors.some((e) => e.includes('tutor_id "mina", esperado "pipo"'))).toBe(true);
    expect(errors.some((e) => e.includes('mínimo 3'))).toBe(true);
    expect(errors.some((e) => e.includes('referenciado 0 vez(es)'))).toBe(true);
  });
});

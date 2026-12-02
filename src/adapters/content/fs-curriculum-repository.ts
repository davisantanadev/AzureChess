import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ExerciseSchema, validateTrailCatalog } from '@/contracts';
import type { Exercise, LessonPlayerData, SectionDefinition, TutorId } from '@/contracts';

/**
 * Repositório de conteúdo baseado em arquivos (`content/`), somente servidor.
 * Lê JSON estático a partir de `process.cwd()` e valida com os schemas Zod.
 * (O pacote `server-only` não está instalado; `node:fs` já impede o uso no cliente.)
 */

export const TUTOR_NAMES: Record<TutorId, string> = {
  pipo: 'Pipo, o Escudeiro',
  mina: 'Mina Centelha',
  bastiao: 'Bastião Roque',
  celina: 'Dama Celina',
  kael: 'Grão-Mestre Kael',
};

const EXIT_HREF = '/aprender';

let catalogCache: SectionDefinition[] | undefined;
let exercisesCache: Map<string, Exercise> | undefined;

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Falha ao ler o conteúdo JSON em "${path}": ${reason}`);
  }
}

export function loadTrailCatalog(): SectionDefinition[] {
  if (catalogCache) return catalogCache;
  const dir = join(process.cwd(), 'content', 'trail');
  const files = readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort();
  const raw = files.map((name) => readJson(join(dir, name)));
  const result = validateTrailCatalog(raw);
  if (!result.ok) {
    throw new Error(
      `Catálogo da trilha inválido em content/trail:\n- ${result.errors.join('\n- ')}`
    );
  }
  catalogCache = [...result.sections].sort((a, b) => a.section_number - b.section_number);
  return catalogCache;
}

export function loadExercisesById(): Map<string, Exercise> {
  if (exercisesCache) return exercisesCache;
  const root = join(process.cwd(), 'content', 'curriculum');
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.json'))
    .sort();
  const map = new Map<string, Exercise>();
  for (const name of files) {
    const path = join(root, name);
    const parsed = ExerciseSchema.safeParse(readJson(path));
    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => issue.message).join('; ');
      throw new Error(`Exercício inválido em "${path}": ${issues}`);
    }
    map.set(parsed.data.exercise_id, parsed.data);
  }
  exercisesCache = map;
  return map;
}

function resolveExercises(ids: string[], owner: string): Exercise[] {
  const byId = loadExercisesById();
  return ids.map((id) => {
    const exercise = byId.get(id);
    if (!exercise) {
      throw new Error(
        `Exercício "${id}" referenciado por "${owner}" não existe em content/curriculum.`
      );
    }
    return exercise;
  });
}

export function getLessonPlayerData(lessonId: string): LessonPlayerData | null {
  const sections = loadTrailCatalog();
  for (const section of sections) {
    for (const unit of section.units) {
      const lesson = unit.lessons.find((item) => item.lesson_id === lessonId);
      if (lesson) {
        return {
          mode: 'lesson',
          activityId: lesson.lesson_id,
          sectionId: lesson.section_id,
          title: lesson.title,
          subtitle: lesson.subtitle,
          tutor: { id: lesson.tutor_id, name: TUTOR_NAMES[lesson.tutor_id] },
          exercises: resolveExercises(lesson.exercise_ids, lesson.lesson_id),
          sections,
          exitHref: EXIT_HREF,
        };
      }
    }
  }
  return null;
}

export function getPlacementPlayerData(sectionId: string): LessonPlayerData | null {
  const sections = loadTrailCatalog();
  const section = sections.find((item) => item.section_id === sectionId);
  const test = section?.placement_test;
  if (!section || !test) return null;
  return {
    mode: 'placement',
    activityId: test.test_id,
    sectionId: section.section_id,
    title: `Teste de Nivelamento — ${section.title}`,
    tutor: { id: section.tutor_id, name: TUTOR_NAMES[section.tutor_id] },
    exercises: resolveExercises(test.exercise_ids, test.test_id),
    minAccuracyPercent: test.min_accuracy_percent,
    sections,
    exitHref: EXIT_HREF,
  };
}

export function listLessonIds(): string[] {
  return loadTrailCatalog().flatMap((section) =>
    section.units.flatMap((unit) => unit.lessons.map((lesson) => lesson.lesson_id))
  );
}

export function listPlacementSectionIds(): string[] {
  return loadTrailCatalog()
    .filter((section) => section.placement_test !== undefined)
    .map((section) => section.section_id);
}

import { z } from 'zod';

export const TUTOR_IDS = ['pipo', 'mina', 'bastiao', 'celina', 'kael'] as const;

export const TutorIdSchema = z.enum(TUTOR_IDS, {
  message: 'Tutor inválido. Esperado: pipo, mina, bastiao, celina ou kael.',
});
export type TutorId = z.infer<typeof TutorIdSchema>;

const idSchema = (label: string) =>
  z
    .string({ message: `${label} deve ser um texto.` })
    .min(1, { message: `${label} não pode ser vazio.` });

const textSchema = (label: string) =>
  z
    .string({ message: `${label} deve ser um texto.` })
    .min(1, { message: `${label} não pode ser vazio.` });

const orderSchema = z
  .number({ message: 'Ordem deve ser um número.' })
  .int({ message: 'Ordem deve ser um inteiro.' })
  .min(1, { message: 'Ordem deve ser maior ou igual a 1.' });

const exerciseIdsSchema = z
  .array(idSchema('ID de exercício'), { message: 'Lista de exercícios inválida.' })
  .min(1, { message: 'Informe ao menos um exercício.' });

export const EloRangeSchema = z
  .object({
    min: z
      .number({ message: 'Elo mínimo deve ser um número.' })
      .int({ message: 'Elo mínimo deve ser um inteiro.' })
      .min(0, { message: 'Elo mínimo deve ser maior ou igual a 0.' }),
    max: z
      .number({ message: 'Elo máximo deve ser um número.' })
      .int({ message: 'Elo máximo deve ser um inteiro.' }),
  })
  .refine((range) => range.max > range.min, {
    message: 'Elo máximo deve ser maior que o mínimo.',
    path: ['max'],
  });
export type EloRange = z.infer<typeof EloRangeSchema>;

export const LessonDefinitionSchema = z.object({
  lesson_id: idSchema('lesson_id'),
  unit_id: idSchema('unit_id'),
  section_id: idSchema('section_id'),
  order: orderSchema,
  title: textSchema('Título da lição'),
  subtitle: textSchema('Subtítulo da lição'),
  estimated_minutes: z
    .number({ message: 'Minutos estimados deve ser um número.' })
    .int({ message: 'Minutos estimados deve ser um inteiro.' })
    .min(1, { message: 'Minutos estimados deve ser maior ou igual a 1.' }),
  tutor_id: TutorIdSchema,
  exercise_ids: exerciseIdsSchema,
});
export type LessonDefinition = z.infer<typeof LessonDefinitionSchema>;

export const UnitDefinitionSchema = z.object({
  unit_id: idSchema('unit_id'),
  section_id: idSchema('section_id'),
  order: orderSchema,
  title: textSchema('Título da unidade'),
  description: textSchema('Descrição da unidade'),
  elo_range: EloRangeSchema,
  tutor_id: TutorIdSchema,
  lessons: z
    .array(LessonDefinitionSchema, { message: 'Lista de lições inválida.' })
    .min(1, { message: 'A unidade deve ter ao menos uma lição.' }),
});
export type UnitDefinition = z.infer<typeof UnitDefinitionSchema>;

export const PlacementTestSchema = z.object({
  test_id: idSchema('test_id'),
  min_accuracy_percent: z
    .number({ message: 'Precisão mínima deve ser um número.' })
    .int({ message: 'Precisão mínima deve ser um inteiro.' })
    .min(0, { message: 'Precisão mínima deve estar entre 0 e 100.' })
    .max(100, { message: 'Precisão mínima deve estar entre 0 e 100.' }),
  exercise_ids: exerciseIdsSchema,
});
export type PlacementTest = z.infer<typeof PlacementTestSchema>;

export const SectionDefinitionSchema = z.object({
  section_id: z
    .string({ message: 'section_id deve ser um texto.' })
    .regex(/^sec_0[1-6]$/, { message: 'section_id inválido. Esperado: sec_01 a sec_06.' }),
  section_number: z
    .number({ message: 'section_number deve ser um número.' })
    .int({ message: 'section_number deve ser um inteiro.' })
    .min(1, { message: 'section_number deve estar entre 1 e 6.' })
    .max(6, { message: 'section_number deve estar entre 1 e 6.' }),
  title: textSchema('Título da seção'),
  elo_range: EloRangeSchema,
  tutor_id: TutorIdSchema,
  placement_test: PlacementTestSchema.optional(),
  units: z
    .array(UnitDefinitionSchema, { message: 'Lista de unidades inválida.' })
    .min(1, { message: 'A seção deve ter ao menos uma unidade.' }),
});
export type SectionDefinition = z.infer<typeof SectionDefinitionSchema>;

export type LessonNodeStatus = 'locked' | 'available' | 'completed' | 'skipped';

export const TrailProgressSnapshotSchema = z.object({
  version: z.literal(1, { message: 'Versão do progresso inválida. Esperado: 1.' }),
  completedLessonIds: z.array(z.string(), { message: 'completedLessonIds inválido.' }),
  skippedUnitIds: z.array(z.string(), { message: 'skippedUnitIds inválido.' }),
  lessonBestAccuracy: z.record(
    z.string(),
    z
      .number({ message: 'Precisão deve ser um número.' })
      .int({ message: 'Precisão deve ser um inteiro.' })
      .min(0, { message: 'Precisão deve estar entre 0 e 100.' })
      .max(100, { message: 'Precisão deve estar entre 0 e 100.' }),
    { message: 'lessonBestAccuracy inválido.' }
  ),
  lastPlayedLessonId: z.string().optional(),
});
export type TrailProgressSnapshot = z.infer<typeof TrailProgressSnapshotSchema>;

export type TrailCatalogValidation =
  { ok: true; sections: SectionDefinition[] } | { ok: false; errors: string[] };

export function validateTrailCatalog(sections: unknown): TrailCatalogValidation {
  const parsed = z
    .array(SectionDefinitionSchema, {
      message: 'O catálogo da trilha deve ser uma lista de seções.',
    })
    .safeParse(sections);

  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) => {
        const where = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
        return `${where}${issue.message}`;
      }),
    };
  }

  const errors: string[] = [];
  const sectionIds = new Set<string>();
  const unitIds = new Set<string>();
  const lessonIds = new Set<string>();
  const testIds = new Set<string>();

  const checkUnique = (set: Set<string>, id: string, label: string) => {
    if (set.has(id)) errors.push(`${label} duplicado: "${id}".`);
    set.add(id);
  };

  const checkOrders = (orders: number[], where: string) => {
    const seen = new Set<number>();
    for (const order of orders) {
      if (seen.has(order)) errors.push(`order ${order} repetido ${where}.`);
      seen.add(order);
    }
  };

  const checkExerciseIds = (ids: string[], where: string) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) errors.push(`exercise_id duplicado "${id}" ${where}.`);
      seen.add(id);
    }
  };

  for (const section of parsed.data) {
    checkUnique(sectionIds, section.section_id, 'section_id');

    if (section.section_id !== `sec_0${section.section_number}`) {
      errors.push(
        `section_number ${section.section_number} incoerente com section_id "${section.section_id}".`
      );
    }
    if (section.placement_test) {
      checkUnique(testIds, section.placement_test.test_id, 'test_id');
      checkExerciseIds(
        section.placement_test.exercise_ids,
        `no teste "${section.placement_test.test_id}"`
      );
    }

    checkOrders(
      section.units.map((u) => u.order),
      `na seção "${section.section_id}"`
    );

    for (const unit of section.units) {
      checkUnique(unitIds, unit.unit_id, 'unit_id');
      if (unit.section_id !== section.section_id) {
        errors.push(
          `A unidade "${unit.unit_id}" aponta para a seção "${unit.section_id}", mas está dentro de "${section.section_id}".`
        );
      }

      checkOrders(
        unit.lessons.map((l) => l.order),
        `na unidade "${unit.unit_id}"`
      );

      for (const lesson of unit.lessons) {
        checkUnique(lessonIds, lesson.lesson_id, 'lesson_id');
        checkExerciseIds(lesson.exercise_ids, `na lição "${lesson.lesson_id}"`);
        if (lesson.unit_id !== unit.unit_id) {
          errors.push(
            `A lição "${lesson.lesson_id}" aponta para a unidade "${lesson.unit_id}", mas está dentro de "${unit.unit_id}".`
          );
        }
        if (lesson.section_id !== section.section_id) {
          errors.push(
            `A lição "${lesson.lesson_id}" aponta para a seção "${lesson.section_id}", mas está dentro de "${section.section_id}".`
          );
        }
      }
    }
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true, sections: parsed.data };
}

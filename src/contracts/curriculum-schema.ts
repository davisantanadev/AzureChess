import { z } from 'zod';
import { isSquare, type ArrowRole, type BoardArrow, type Square } from '../core/chess/types';

export const EXERCISE_TYPES = [
  'PLAY_MOVE',
  'GUIDED_THEORY',
  'MULTIPLE_CHOICE',
  'BLUNDER_CHECK',
  'OPENING_TRAINER',
] as const;

export const ExerciseTypeSchema = z.enum(EXERCISE_TYPES, {
  message:
    'Tipo de exercício inválido. Esperado: PLAY_MOVE, GUIDED_THEORY, MULTIPLE_CHOICE, BLUNDER_CHECK ou OPENING_TRAINER.',
});

export type ExerciseType = z.infer<typeof ExerciseTypeSchema>;

const ARROW_COLOR_TO_ROLE = {
  green: 'good',
  red: 'threat',
  yellow: 'plan',
  good: 'good',
  threat: 'threat',
  plan: 'plan',
} as const satisfies Record<string, ArrowRole>;

const ArrowColorSchema = z.enum(['green', 'red', 'yellow', 'good', 'threat', 'plan'], {
  message: 'Cor de seta inválida. Esperado: green, red, yellow, good, threat ou plan.',
});

const ArrowRoleSchema = z.enum(['good', 'threat', 'plan'], {
  message: 'Papel de seta inválido. Esperado: good, threat ou plan.',
});

const SquareSchema = z.custom<Square>(
  (value): value is Square => typeof value === 'string' && isSquare(value),
  {
    message: 'Casa algébrica inválida (esperado a1..h8).',
  }
);

export const ExerciseArrowInputSchema = z
  .object({
    from: SquareSchema,
    to: SquareSchema,
    color: ArrowColorSchema.optional(),
    role: ArrowRoleSchema.optional(),
  })
  .superRefine((arrow, ctx) => {
    if (arrow.color === undefined && arrow.role === undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'Seta deve informar "color" ou "role".',
      });
    }
  })
  .transform((arrow): BoardArrow => {
    const resolvedRole: ArrowRole =
      arrow.role ?? (arrow.color !== undefined ? ARROW_COLOR_TO_ROLE[arrow.color] : 'plan');
    return {
      from: arrow.from,
      to: arrow.to,
      role: resolvedRole,
    };
  });

export const ExerciseSchema = z.object({
  exercise_id: z.string().trim().min(1, 'exercise_id é obrigatório.'),
  lesson_id: z.string().trim().min(1, 'lesson_id é obrigatório.'),
  type: ExerciseTypeSchema,
  elo_rating: z
    .number({ message: 'elo_rating deve ser um número inteiro.' })
    .int('elo_rating deve ser um número inteiro.')
    .min(0, 'elo_rating não pode ser negativo.')
    .max(3500, 'elo_rating não pode ultrapassar 3500.'),
  fen: z.string().trim().min(1, 'fen é obrigatório.'),
  orientation: z.enum(['white', 'black'], {
    message: 'orientation deve ser "white" ou "black".',
  }),
  tutor_prompt: z.string().trim().min(1, 'tutor_prompt é obrigatório.'),
  solution_uci: z.array(z.string().trim().min(1, 'Lance UCI não pode ser vazio.')).default([]),
  arrows: z.array(ExerciseArrowInputSchema).default([]),
  hints: z.array(z.string().trim().min(1, 'Dica não pode ser vazia.')).default([]),
  feedback_success: z.string().trim().min(1, 'feedback_success é obrigatório.'),
  feedback_error: z.string().trim().min(1, 'feedback_error é obrigatório.'),
  concept_tags: z
    .array(z.string().trim().min(1, 'Tag de conceito não pode ser vazia.'))
    .default([]),
  opponent_pre_move_uci: z.string().trim().min(4, 'opponent_pre_move_uci inválido.').optional(),
  choices: z
    .array(z.string().trim().min(1, 'Alternativa não pode ser vazia.'))
    .min(2, 'choices deve conter ao menos 2 alternativas.')
    .optional(),
  correct_choice_index: z
    .number({ message: 'correct_choice_index deve ser um número inteiro.' })
    .int('correct_choice_index deve ser um número inteiro.')
    .min(0, 'correct_choice_index não pode ser negativo.')
    .optional(),
});

export type Exercise = z.infer<typeof ExerciseSchema>;
export type ExerciseInput = z.input<typeof ExerciseSchema>;

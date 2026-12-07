import { z } from 'zod';
import { EngineScoreSchema } from './engine-port';

export const MOVE_CLASSIFICATIONS = [
  'book',
  'brilliant',
  'great',
  'best',
  'good',
  'inaccuracy',
  'mistake',
  'blunder',
] as const;

export const MoveClassificationSchema = z.enum(MOVE_CLASSIFICATIONS, {
  message: 'Classificação inválida.',
});
export type MoveClassification = z.infer<typeof MoveClassificationSchema>;

const textSchema = (label: string) =>
  z
    .string({ message: `${label} deve ser um texto.` })
    .min(1, { message: `${label} não pode ser vazio.` });

const plySchema = z
  .number({ message: 'ply deve ser um número.' })
  .int({ message: 'ply deve ser um inteiro.' })
  .min(1, { message: 'ply deve ser maior ou igual a 1.' });

const colorSchema = z.enum(['w', 'b'], { message: 'Cor inválida. Esperado: w ou b.' });

const percentSchema = (label: string) =>
  z
    .number({ message: `${label} deve ser um número.` })
    .min(0, { message: `${label} deve estar entre 0 e 100.` })
    .max(100, { message: `${label} deve estar entre 0 e 100.` });

const countSchema = z
  .number({ message: 'Contagem deve ser um número.' })
  .int({ message: 'Contagem deve ser um inteiro.' })
  .min(0, { message: 'Contagem deve ser maior ou igual a 0.' });

export const ReviewedMoveSchema = z.object({
  ply: plySchema,
  moveNumber: z
    .number({ message: 'moveNumber deve ser um número.' })
    .int({ message: 'moveNumber deve ser um inteiro.' })
    .min(1, { message: 'moveNumber deve ser maior ou igual a 1.' }),
  mover: colorSchema,
  fenBefore: textSchema('fenBefore'),
  fenAfter: textSchema('fenAfter'),
  playedUci: textSchema('playedUci'),
  playedSan: textSchema('playedSan'),
  bestMoveUci: z
    .string({ message: 'bestMoveUci deve ser um texto.' })
    .min(1, { message: 'bestMoveUci não pode ser vazio.' })
    .nullable(),
  scoreBefore: EngineScoreSchema,
  scoreAfter: EngineScoreSchema,
  winPercentBefore: percentSchema('winPercentBefore'),
  winPercentAfter: percentSchema('winPercentAfter'),
  deltaWin: percentSchema('deltaWin'),
  accuracy: percentSchema('accuracy'),
  classification: MoveClassificationSchema,
  explanationPtBr: textSchema('Explicação'),
  isSacrifice: z.boolean({ message: 'isSacrifice deve ser booleano.' }).optional(),
  isOnlyMove: z.boolean({ message: 'isOnlyMove deve ser booleano.' }).optional(),
});
export type ReviewedMove = z.infer<typeof ReviewedMoveSchema>;

export const RetryPuzzleSchema = z.object({
  id: textSchema('id'),
  ply: plySchema,
  mover: colorSchema,
  fenBefore: textSchema('fenBefore'),
  playedUci: textSchema('playedUci'),
  playedSan: textSchema('playedSan'),
  bestMoveUci: textSchema('bestMoveUci'),
  classification: z.enum(['mistake', 'blunder'], {
    message: 'Classificação de reforço inválida. Esperado: mistake ou blunder.',
  }),
  explanationPtBr: textSchema('Explicação'),
});
export type RetryPuzzle = z.infer<typeof RetryPuzzleSchema>;

export const ClassificationCountsSchema = z.object({
  book: countSchema,
  brilliant: countSchema,
  great: countSchema,
  best: countSchema,
  good: countSchema,
  inaccuracy: countSchema,
  mistake: countSchema,
  blunder: countSchema,
});
export type ClassificationCounts = z.infer<typeof ClassificationCountsSchema>;

export const PlayerReviewSummarySchema = z.object({
  accuracy: percentSchema('accuracy'),
  counts: ClassificationCountsSchema,
  moveCount: countSchema,
});
export type PlayerReviewSummary = z.infer<typeof PlayerReviewSummarySchema>;

export const GameReviewReportSchema = z.object({
  white: PlayerReviewSummarySchema,
  black: PlayerReviewSummarySchema,
  moves: z.array(ReviewedMoveSchema, { message: 'Lista de lances inválida.' }),
  retryPuzzles: z.array(RetryPuzzleSchema, { message: 'Lista de reforços inválida.' }),
});
export type GameReviewReport = z.infer<typeof GameReviewReportSchema>;

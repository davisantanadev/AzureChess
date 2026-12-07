import { z } from 'zod';

/**
 * Sinal de cancelamento estrutural, compatível com `AbortSignal` sem depender de DOM
 * (o núcleo compila com `types: []`).
 */
export interface CancellationSignal {
  readonly aborted: boolean;
  addEventListener?(type: 'abort', listener: () => void, options?: { once?: boolean }): void;
  removeEventListener?(type: 'abort', listener: () => void): void;
}

const intSchema = (label: string) =>
  z
    .number({ message: `${label} deve ser um número.` })
    .int({ message: `${label} deve ser um inteiro.` });

/**
 * Pontuação UCI sempre do ponto de vista do LADO A JOGAR no FEN avaliado.
 * `mate` positivo: o lado a jogar dá mate; negativo: leva mate. Mate 0 é inválido.
 */
export const EngineScoreSchema = z.discriminatedUnion(
  'type',
  [
    z.object({ type: z.literal('cp'), value: intSchema('Valor em centipeões') }),
    z.object({
      type: z.literal('mate'),
      value: intSchema('Distância de mate').refine((value) => value !== 0, {
        message: 'Distância de mate não pode ser 0.',
      }),
    }),
  ],
  { message: 'Pontuação inválida. Esperado: cp ou mate.' }
);
export type EngineScore = z.infer<typeof EngineScoreSchema>;

export const MultiPvLineSchema = z.object({
  multipv: intSchema('multipv').min(1, { message: 'multipv deve ser maior ou igual a 1.' }),
  depth: intSchema('Profundidade').min(0, { message: 'Profundidade deve ser maior ou igual a 0.' }),
  score: EngineScoreSchema,
  pvUci: z.array(
    z
      .string({ message: 'Lance UCI deve ser um texto.' })
      .min(4, { message: 'Lance UCI deve ter ao menos 4 caracteres.' }),
    { message: 'Variante principal inválida.' }
  ),
});
export type MultiPvLine = z.infer<typeof MultiPvLineSchema>;

export const EngineAnalysisResultSchema = z.object({
  fen: z
    .string({ message: 'FEN deve ser um texto.' })
    .min(1, { message: 'FEN não pode ser vazio.' }),
  depth: intSchema('Profundidade').min(0, { message: 'Profundidade deve ser maior ou igual a 0.' }),
  bestMoveUci: z.string({ message: 'Melhor lance deve ser um texto.' }).nullable(),
  lines: z.array(MultiPvLineSchema, { message: 'Lista de linhas inválida.' }),
});
export type EngineAnalysisResult = z.infer<typeof EngineAnalysisResultSchema>;

export interface EngineEvaluateOptions {
  depth: number;
  multiPv?: number;
  signal?: CancellationSignal;
}

/** Porta do motor de xadrez. Toda pontuação retornada é do lado a jogar em `fen`. */
export interface EnginePort {
  evaluate(fen: string, options: EngineEvaluateOptions): Promise<EngineAnalysisResult>;
  dispose(): void;
}

import { z } from 'zod';
import type { CancellationSignal } from './engine-port';
import { TutorIdSchema } from './trail-schema';

export { TutorIdSchema };
export type { TutorId } from './trail-schema';

export const BOT_ASSIST_MODES = ['tutor', 'friendly', 'challenge'] as const;
export const BotAssistModeSchema = z.enum(BOT_ASSIST_MODES, {
  message: 'Modo de assistência inválido. Esperado: tutor, friendly ou challenge.',
});
export type BotAssistMode = z.infer<typeof BotAssistModeSchema>;

export const BOT_MOVE_SOURCES = ['maia2', 'engine-calibrated'] as const;
export const BotMoveSourceSchema = z.enum(BOT_MOVE_SOURCES, {
  message: 'Fonte de lance inválida. Esperado: maia2 ou engine-calibrated.',
});
export type BotMoveSource = z.infer<typeof BotMoveSourceSchema>;

const textSchema = (label: string) =>
  z
    .string({ message: `${label} deve ser um texto.` })
    .min(1, { message: `${label} não pode ser vazio.` });

export const BotProfileSchema = z.object({
  id: TutorIdSchema,
  name: textSchema('Nome do bot'),
  title: textSchema('Título do bot'),
  targetElo: z
    .number({ message: 'Elo alvo deve ser um número.' })
    .int({ message: 'Elo alvo deve ser um inteiro.' })
    .min(100, { message: 'Elo alvo deve ser maior ou igual a 100.' })
    .max(3500, { message: 'Elo alvo deve ser menor ou igual a 3500.' }),
  eloLabel: textSchema('Faixa de Elo'),
  styleSummary: textSchema('Resumo de estilo'),
  openingBlurbs: z
    .array(textSchema('Comentário de abertura'), { message: 'Comentários de abertura inválidos.' })
    .min(1, { message: 'Informe ao menos um comentário de abertura.' }),
});
export type BotProfile = z.infer<typeof BotProfileSchema>;

/** Elenco da Guilda de Lápis-Lazúli como bots jogáveis (PRODUCT.md, seção 2). */
export const GUILD_BOT_PROFILES: readonly BotProfile[] = Object.freeze([
  {
    id: 'pipo',
    name: 'Pipo',
    title: 'o Escudeiro',
    targetElo: 400,
    eloLabel: '250–500 Elo',
    styleSummary:
      'Joga com calma e carinho, mexe as peças com cuidado e às vezes deixa uma peça sem proteção. Ótimo para treinar as regras sem pressão.',
    openingBlurbs: [
      'Vamos jogar? Prometo ir devagar e explicar o que eu fizer!',
      'Primeiro, vou tirar meus peões do caminho. Sua vez!',
    ],
  },
  {
    id: 'mina',
    name: 'Mina Centelha',
    title: 'a Caçadora de Táticas',
    targetElo: 850,
    eloLabel: '650–1050 Elo',
    styleSummary:
      'Rápida e atrevida, adora atacar e armar garfos e xeques. Fica atenta a peças penduradas, mas pode se afobar na defesa.',
    openingBlurbs: [
      'Cuidado com as suas peças soltas, eu enxergo todas elas!',
      'Bora acender uma centelha nesse tabuleiro!',
    ],
  },
  {
    id: 'bastiao',
    name: 'Bastião Roque',
    title: 'o Guardião da Estrutura',
    targetElo: 1250,
    eloLabel: '1100–1450 Elo',
    styleSummary:
      'Sólido e paciente, desenvolve as peças com método e cuida da estrutura de peões. Prefere posições firmes a aventuras arriscadas.',
    openingBlurbs: [
      'Uma boa abertura é como uma boa muralha: começa pelas fundações.',
      'Sem pressa. Vou desenvolver minhas peças e fazer o roque cedo.',
    ],
  },
  {
    id: 'celina',
    name: 'Dama Celina',
    title: 'a Estrategista',
    targetElo: 1700,
    eloLabel: '1550–1850 Elo',
    styleSummary:
      'Estratégica e preventiva, antecipa os planos do adversário e converte pequenas vantagens em finais bem jogados.',
    openingBlurbs: [
      'Antes de atacar, eu me pergunto o que você quer fazer. Vamos ver o seu plano.',
      'Pequenas vantagens vencem partidas. Terei paciência.',
    ],
  },
  {
    id: 'kael',
    name: 'Grão-Mestre Kael',
    title: 'o Calculista',
    targetElo: 2150,
    eloLabel: '2000–2400+ Elo',
    styleSummary:
      'Calcula variantes a fundo e não teme sacrifícios dinâmicos. Joga com a precisão das partidas clássicas e castiga qualquer imprecisão.',
    openingBlurbs: [
      'Mostre-me suas melhores ideias. Eu calculo cada uma delas.',
      'Um sacrifício bem calculado vale mais que mil lances tímidos.',
    ],
  },
]);

export interface BotChooseMoveOptions {
  signal?: CancellationSignal;
}

export const BotMoveResultSchema = z.object({
  uci: z
    .string({ message: 'Lance UCI deve ser um texto.' })
    .min(4, { message: 'Lance UCI deve ter ao menos 4 caracteres.' }),
  source: BotMoveSourceSchema,
});
export type BotMoveResult = z.infer<typeof BotMoveResultSchema>;

export interface BotPort {
  chooseMove(
    fen: string,
    profile: BotProfile,
    options?: BotChooseMoveOptions
  ): Promise<BotMoveResult>;
  dispose?(): void;
}

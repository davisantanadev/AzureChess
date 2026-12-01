import mateF7Sample from '../../../content/curriculum/samples/ex_tactic_mate_f7_001.json';
import { ExerciseSchema } from '@/contracts';
import {
  DEFAULT_START_FEN,
  type BoardArrow,
  type BoardOrientation,
  type SquareHighlight,
} from '@/core';

export type PresetPositionId =
  'initial' | 'mate-f7' | 'underpromotion-knight' | 'en-passant' | 'stalemate-trap';

export interface PresetPosition {
  id: PresetPositionId;
  label: string;
  fen: string;
  orientation: BoardOrientation;
  tutorName: string;
  tutorPrompt: string;
  arrows: BoardArrow[];
  highlights?: SquareHighlight[];
}

const mateF7Exercise = ExerciseSchema.parse(mateF7Sample);

export const INITIAL_PRESET_POSITION: PresetPosition = {
  id: 'initial',
  label: 'Posição Inicial',
  fen: DEFAULT_START_FEN,
  orientation: 'white',
  tutorName: 'Pipo, o Escudeiro',
  tutorPrompt:
    'Bem-vindo à bancada do AzureChess! Mova qualquer peça por clique ou arraste para dominar o centro.',
  arrows: [],
};

export const PRESET_POSITIONS: readonly PresetPosition[] = [
  INITIAL_PRESET_POSITION,
  {
    id: 'mate-f7',
    label: 'Mate do Pastor (f7)',
    fen: mateF7Exercise.fen,
    orientation: mateF7Exercise.orientation,
    tutorName: 'Pipo, o Escudeiro',
    tutorPrompt: mateF7Exercise.tutor_prompt,
    arrows: mateF7Exercise.arrows,
    highlights: [{ square: 'f7', tone: 'hint' }],
  },
  {
    id: 'underpromotion-knight',
    label: 'Subpromoção Tática',
    fen: '8/2q1P3/5k2/8/8/8/6PP/6K1 w - - 0 1',
    orientation: 'white',
    tutorName: 'Pipo, o Escudeiro',
    tutorPrompt:
      'Nem toda promoção pede Dama! Avance o peão de e7 até e8 e escolha o Cavalo para aplicar um garfo real.',
    arrows: [
      { from: 'e7', to: 'e8', role: 'good' },
      { from: 'e8', to: 'f6', role: 'plan' },
      { from: 'e8', to: 'c7', role: 'threat' },
    ],
  },
  {
    id: 'en-passant',
    label: 'En Passant',
    fen: 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3',
    orientation: 'white',
    tutorName: 'Pipo, o Escudeiro',
    tutorPrompt:
      'O peão preto acabou de avançar duas casas até d5. Capture na diagonal para d6 usando o En Passant!',
    arrows: [{ from: 'e5', to: 'd6', role: 'good' }],
  },
  {
    id: 'stalemate-trap',
    label: 'Armadilha de Afogamento',
    fen: '7k/8/5K2/8/6Q1/8/8/8 w - - 0 1',
    orientation: 'white',
    tutorName: 'Pipo, o Escudeiro',
    tutorPrompt:
      'Cuidado para não trancar o Rei adversário sem dar xeque! Evite Qg6 (afogamento) e dê mate em g7.',
    arrows: [
      { from: 'g4', to: 'g7', role: 'good' },
      { from: 'g4', to: 'g6', role: 'threat' },
    ],
  },
];

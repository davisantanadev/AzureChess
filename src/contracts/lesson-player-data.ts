import type { Exercise } from './curriculum-schema';
import type { SectionDefinition, TutorId } from './trail-schema';

/** Tutor exibido no balão do player (avatar com a inicial + nome completo). */
export type LessonPlayerTutor = {
  id: TutorId;
  name: string;
};

/**
 * Dados serializáveis montados no servidor (RSC) a partir de `content/`.
 * Cruzam a fronteira RSC -> Client sem funções.
 */
export type LessonPlayerData = {
  mode: 'lesson' | 'placement';
  /** `lesson_id` no modo lição; `test_id` no modo nivelamento. */
  activityId: string;
  /** Seção da lição ou seção alvo do nivelamento (RN08). */
  sectionId: string;
  title: string;
  subtitle?: string;
  tutor: LessonPlayerTutor;
  exercises: Exercise[];
  /** Obrigatório no modo nivelamento (`placement_test.min_accuracy_percent`). */
  minAccuracyPercent?: number;
  /** Catálogo completo, usado por `applyPlacementTestResult` ao concluir o nivelamento. */
  sections: SectionDefinition[];
  /** Para onde o botão Fechar e "Voltar para a Trilha" levam. */
  exitHref: string;
};

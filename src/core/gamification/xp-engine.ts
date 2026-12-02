/** Motor de XP e gemas por conclusão de lição/placement (puro, sem relógio nem aleatoriedade). */

export const LESSON_BASE_XP = 20;
export const LESSON_PERFECT_BONUS_XP = 10;
export const LESSON_GOOD_ACCURACY_BONUS_XP = 5;
export const LESSON_GOOD_ACCURACY_THRESHOLD = 80;
export const LESSON_FIRST_COMPLETION_GEMS = 5;
export const LESSON_PRACTICE_XP = 10;
export const PLACEMENT_PASSED_XP = 50;
export const PLACEMENT_PASSED_GEMS = 20;

export interface LessonRewardInput {
  mode: 'lesson' | 'placement';
  /** A lição já foi concluída antes por este usuário (prática repetida). Ignorado no placement. */
  alreadyCompleted: boolean;
  /** Precisão da sessão: inteiro de 0 a 100. */
  accuracyPercent: number;
  /** Lição/placement aprovado. */
  passed: boolean;
}

export interface LessonReward {
  xp: number;
  gems: number;
}

/**
 * Calcula a recompensa de uma sessão concluída.
 * @throws RangeError se `accuracyPercent` não for inteiro entre 0 e 100.
 */
export function computeLessonReward(input: LessonRewardInput): LessonReward {
  const { mode, alreadyCompleted, accuracyPercent, passed } = input;
  if (!Number.isInteger(accuracyPercent) || accuracyPercent < 0 || accuracyPercent > 100) {
    throw new RangeError('accuracyPercent deve ser um inteiro entre 0 e 100.');
  }

  if (mode === 'placement') {
    return passed ? { xp: PLACEMENT_PASSED_XP, gems: PLACEMENT_PASSED_GEMS } : { xp: 0, gems: 0 };
  }

  // Sessão de lição não aprovada não rende nada (suposição: o plano só define lição "concluída").
  if (!passed) return { xp: 0, gems: 0 };
  if (alreadyCompleted) return { xp: LESSON_PRACTICE_XP, gems: 0 };

  let xp = LESSON_BASE_XP;
  if (accuracyPercent === 100) xp += LESSON_PERFECT_BONUS_XP;
  if (accuracyPercent >= LESSON_GOOD_ACCURACY_THRESHOLD) xp += LESSON_GOOD_ACCURACY_BONUS_XP;
  return { xp, gems: LESSON_FIRST_COMPLETION_GEMS };
}

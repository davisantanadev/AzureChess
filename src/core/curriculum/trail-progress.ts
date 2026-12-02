import type {
  LessonNodeStatus,
  SectionDefinition,
  TrailProgressSnapshot,
} from '../../contracts/trail-schema';

export function createEmptyTrailProgress(): TrailProgressSnapshot {
  return {
    version: 1,
    completedLessonIds: [],
    skippedUnitIds: [],
    lessonBestAccuracy: {},
  };
}

interface FlatLesson {
  lessonId: string;
  unitId: string;
}

function flattenLessons(sections: readonly SectionDefinition[]): FlatLesson[] {
  const result: FlatLesson[] = [];
  const orderedSections = [...sections].sort((a, b) => a.section_number - b.section_number);
  for (const section of orderedSections) {
    const units = [...section.units].sort((a, b) => a.order - b.order);
    for (const unit of units) {
      const lessons = [...unit.lessons].sort((a, b) => a.order - b.order);
      for (const lesson of lessons) {
        result.push({ lessonId: lesson.lesson_id, unitId: unit.unit_id });
      }
    }
  }
  return result;
}

/** RN07: a primeira lição nasce disponível; cada lição libera a seguinte ao ser concluída/pulada. */
export function computeLessonStatuses(
  sections: readonly SectionDefinition[],
  snapshot: TrailProgressSnapshot
): Record<string, LessonNodeStatus> {
  const completed = new Set(snapshot.completedLessonIds);
  const skipped = new Set(snapshot.skippedUnitIds);
  const statuses: Record<string, LessonNodeStatus> = {};
  let previous: LessonNodeStatus | null = null;

  for (const { lessonId, unitId } of flattenLessons(sections)) {
    let status: LessonNodeStatus;
    if (completed.has(lessonId)) {
      status = 'completed';
    } else if (skipped.has(unitId)) {
      status = 'skipped';
    } else if (previous === null || previous === 'completed' || previous === 'skipped') {
      status = 'available';
    } else {
      status = 'locked';
    }
    statuses[lessonId] = status;
    previous = status;
  }
  return statuses;
}

export function completeLesson(
  snapshot: TrailProgressSnapshot,
  lessonId: string,
  accuracyPercent: number
): TrailProgressSnapshot {
  if (!Number.isInteger(accuracyPercent) || accuracyPercent < 0 || accuracyPercent > 100) {
    throw new Error(`Precisão inválida (${accuracyPercent}): esperado inteiro entre 0 e 100.`);
  }
  const previousBest = snapshot.lessonBestAccuracy[lessonId];
  return {
    ...snapshot,
    completedLessonIds: snapshot.completedLessonIds.includes(lessonId)
      ? [...snapshot.completedLessonIds]
      : [...snapshot.completedLessonIds, lessonId],
    lessonBestAccuracy: {
      ...snapshot.lessonBestAccuracy,
      [lessonId]:
        previousBest === undefined ? accuracyPercent : Math.max(previousBest, accuracyPercent),
    },
    lastPlayedLessonId: lessonId,
  };
}

/** RN08: passar no teste de nivelamento pula todas as unidades das seções anteriores à alvo. */
export function applyPlacementTestResult(
  snapshot: TrailProgressSnapshot,
  sections: readonly SectionDefinition[],
  targetSectionId: string,
  passed: boolean
): TrailProgressSnapshot {
  const target = sections.find((s) => s.section_id === targetSectionId);
  if (!target) {
    throw new Error(`Seção alvo "${targetSectionId}" não existe no catálogo da trilha.`);
  }
  if (!target.placement_test) {
    throw new Error(`A seção "${targetSectionId}" não possui placement_test.`);
  }
  if (!passed) return snapshot;

  const skipped = new Set(snapshot.skippedUnitIds);
  for (const section of sections) {
    if (section.section_number < target.section_number) {
      for (const unit of section.units) skipped.add(unit.unit_id);
    }
  }
  return { ...snapshot, skippedUnitIds: [...skipped] };
}

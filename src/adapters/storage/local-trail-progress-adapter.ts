import type { TrailProgressPort } from '../../contracts/trail-progress-port';
import {
  TrailProgressSnapshotSchema,
  type TrailProgressSnapshot,
} from '../../contracts/trail-schema';
import { createEmptyTrailProgress } from '../../core/curriculum/trail-progress';

export const TRAIL_PROGRESS_STORAGE_KEY = 'azurechess:trail-progress:v1';

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface LocalTrailProgressAdapterOptions {
  storage?: StorageLike | null;
}

function resolveDefaultStorage(): StorageLike | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function cloneSnapshot(snapshot: TrailProgressSnapshot): TrailProgressSnapshot {
  return {
    ...snapshot,
    completedLessonIds: [...snapshot.completedLessonIds],
    skippedUnitIds: [...snapshot.skippedUnitIds],
    lessonBestAccuracy: { ...snapshot.lessonBestAccuracy },
  };
}

/**
 * Adapter de progresso da trilha em localStorage (com fallback em memória).
 * Chame `load()` apenas no cliente (em efeito ou `useSyncExternalStore`), nunca durante a
 * renderização SSR, para evitar mismatch de hidratação.
 */
export function createLocalTrailProgressAdapter(
  options: LocalTrailProgressAdapterOptions = {}
): TrailProgressPort {
  const storage = options.storage === undefined ? resolveDefaultStorage() : options.storage;
  let memory: TrailProgressSnapshot | null = null;

  return {
    load() {
      if (memory) return cloneSnapshot(memory);
      if (!storage) return createEmptyTrailProgress();
      try {
        const raw = storage.getItem(TRAIL_PROGRESS_STORAGE_KEY);
        if (raw === null) return createEmptyTrailProgress();
        const parsed = TrailProgressSnapshotSchema.safeParse(JSON.parse(raw));
        return parsed.success ? parsed.data : createEmptyTrailProgress();
      } catch {
        return createEmptyTrailProgress();
      }
    },
    save(snapshot) {
      const valid = TrailProgressSnapshotSchema.parse(snapshot);
      if (!storage) {
        memory = cloneSnapshot(valid);
        return;
      }
      try {
        storage.setItem(TRAIL_PROGRESS_STORAGE_KEY, JSON.stringify(valid));
        memory = null;
      } catch {
        memory = cloneSnapshot(valid);
      }
    },
    reset() {
      memory = null;
      if (!storage) return;
      try {
        storage.removeItem(TRAIL_PROGRESS_STORAGE_KEY);
      } catch {
        // armazenamento indisponível: nada a limpar além da memória
      }
    },
  };
}

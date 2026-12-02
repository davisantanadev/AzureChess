import type { GamificationHttpClient } from '@/adapters/http/gamification-http-client';
import type { TrailProgressPort, TrailProgressSnapshot } from '@/contracts';

/**
 * Sincronização da trilha local <-> servidor (o servidor valida RN07 com o progresso dele).
 * Push: `POST /api/progress/migrate-guest` (união/max, idempotente). Pull: `GET /api/progress`,
 * mesclado no `localStorage`. Nunca lança: offline/erro => resultado `offline`/`unchanged`.
 */

/** União de lições/unidades, `max` da precisão por lição; `lastPlayedLessonId` local tem prioridade. */
export function mergeTrailSnapshots(
  local: TrailProgressSnapshot,
  remote: TrailProgressSnapshot
): TrailProgressSnapshot {
  const union = (a: readonly string[], b: readonly string[]) => [...new Set([...a, ...b])];
  const accuracy: Record<string, number> = { ...remote.lessonBestAccuracy };
  for (const [lessonId, value] of Object.entries(local.lessonBestAccuracy)) {
    accuracy[lessonId] = Math.max(value, accuracy[lessonId] ?? 0);
  }
  const lastPlayedLessonId = local.lastPlayedLessonId ?? remote.lastPlayedLessonId;
  return {
    version: 1,
    completedLessonIds: union(local.completedLessonIds, remote.completedLessonIds),
    skippedUnitIds: union(local.skippedUnitIds, remote.skippedUnitIds),
    lessonBestAccuracy: accuracy,
    ...(lastPlayedLessonId !== undefined ? { lastPlayedLessonId } : {}),
  };
}

function isEmpty(snapshot: TrailProgressSnapshot): boolean {
  return (
    snapshot.completedLessonIds.length === 0 &&
    snapshot.skippedUnitIds.length === 0 &&
    Object.keys(snapshot.lessonBestAccuracy).length === 0
  );
}

function sameSnapshot(a: TrailProgressSnapshot, b: TrailProgressSnapshot): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export type ProgressSyncResult = 'synced' | 'offline';

export async function syncTrailProgress(deps: {
  port: TrailProgressPort;
  api: Pick<GamificationHttpClient, 'migrateGuestProgress' | 'fetchProgress'>;
}): Promise<ProgressSyncResult> {
  try {
    const local = deps.port.load();
    if (!isEmpty(local)) {
      const pushed = await deps.api.migrateGuestProgress(local);
      if (!pushed.ok && pushed.kind === 'unavailable') return 'offline';
      // `rule` (422) não é falha de rede: segue para o pull.
    }
    const remote = await deps.api.fetchProgress();
    // Relê o local: a pessoa pode ter jogado enquanto as chamadas corriam.
    const current = deps.port.load();
    const merged = mergeTrailSnapshots(current, remote);
    if (!sameSnapshot(current, merged)) deps.port.save(merged);
    return 'synced';
  } catch {
    return 'offline';
  }
}

let inflight: Promise<ProgressSyncResult> | null = null;

/** Single-flight por aba: chamadas concorrentes compartilham a mesma sincronização. */
export function syncTrailProgressOnce(
  deps: Parameters<typeof syncTrailProgress>[0]
): Promise<ProgressSyncResult> {
  inflight ??= syncTrailProgress(deps).finally(() => {
    inflight = null;
  });
  return inflight;
}

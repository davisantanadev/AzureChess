import type { TrailProgressSnapshot } from './trail-schema';

export interface TrailProgressPort {
  load(): TrailProgressSnapshot;
  save(snapshot: TrailProgressSnapshot): void;
  reset(): void;
}

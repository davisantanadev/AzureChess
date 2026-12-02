import type {
  AlternativeMoveValidatorPort,
  LessonPlayerData,
  TrailProgressPort,
} from '@/contracts';
import type { AudioSfxPort } from '@/core';

export type { LessonPlayerData, LessonPlayerTutor } from '@/contracts';

/** Portas concretas injetadas pelo Composition Root client-side em `src/app/`. */
export type LessonPlayerPorts = {
  audioPort?: AudioSfxPort;
  progressPort: TrailProgressPort;
  moveValidator?: AlternativeMoveValidatorPort;
};

export type LessonPlayerProps = LessonPlayerData & LessonPlayerPorts;

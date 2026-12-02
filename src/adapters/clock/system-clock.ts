import type { ClockPort } from '@/contracts/clock-port';

/**
 * Relógio real do processo. ÚNICO lugar fora de testes que lê `Date.now()` (FF-02: o domínio em
 * `src/core` recebe o tempo por `ClockPort`; o lint de determinismo só cobre `src/core`).
 */
export const systemClock: ClockPort = {
  nowMs: () => Date.now(),
};

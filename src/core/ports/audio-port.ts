/**
 * Eventos sonoros de xadrez e lições para reprodução em adapters de áudio.
 */
export type ChessSoundEvent =
  | 'move'
  | 'capture'
  | 'check'
  | 'castle'
  | 'promote'
  | 'illegal'
  | 'lesson-correct'
  | 'lesson-wrong'
  | 'lesson-complete';

/**
 * Porta pura de efeitos sonoros (implementada na camada de adapters).
 */
export interface AudioSfxPort {
  play(event: ChessSoundEvent): void;
  setEnabled(enabled: boolean): void;
  isEnabled(): boolean;
}

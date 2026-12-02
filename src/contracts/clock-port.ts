/**
 * Relógio injetável (`FF-02`): o domínio nunca chama `Date.now()` / `new Date()`
 * diretamente. O adapter real usa o relógio do sistema; os testes usam um relógio fixo.
 */
export interface ClockPort {
  /** Milissegundos desde a época Unix (UTC). */
  nowMs(): number;
}

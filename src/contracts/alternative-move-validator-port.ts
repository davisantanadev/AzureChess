/**
 * Gancho para aceitar lances alternativos equivalentes (RN02, Fase 4).
 * Na Fase 2 o motor usa comparação UCI exata; na Fase 4 um adapter de engine
 * (ex.: Stockfish em Web Worker, depth >= 14) implementa esta porta.
 */
export interface AlternativeMoveValidatorPort {
  isEquivalentWinningMove?(
    fen: string,
    candidateUci: string,
    expectedSolutionsUci: readonly string[]
  ): Promise<boolean> | boolean;
}

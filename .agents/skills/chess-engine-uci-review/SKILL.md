---
name: chess-engine-uci-review
description: Regras de isolamento GPLv3 do stockfish-19-lite-single.wasm em Web Worker UCI e algoritmo determinístico de Game Review (curva Lichess Win% e classificação de lances) no AzureChess.
---

# Engine UCI Isolada & Game Review Determinístico

Use esta skill ao implementar ou revisar `src/adapters/engine-stockfish/**`, validação multi-solução (`RN02`), Sandbox MultiPV ou Revisão Pós-Partida (`RN09`–`RN10`).

## 1. Isolamento GPLv3 & Protocolo UCI (`ADR-002`)

- **Proibido bundlar Stockfish:** `stockfish-19-lite-single.wasm` (e seu loader JS estático) deve permanecer em `public/engines/` fora do grafo de build do Next.js/Webpack/Turbopack.
- **Fronteira `EnginePort`:** o app conversa apenas via interface tipada em `src/contracts/` implementada por um Web Worker dedicado que troca strings UCI puras (`uci`, `isready`, `ucinewgame`, `setoption name MultiPV value N`, `position fen <fen>`, `go depth <d>`, `stop`).
- **Sem dependência de `COOP/COEP`:** utilize a build `lite-single` (~1.7 MB) para funcionar em qualquer contexto PWA/EdgePWA sem exigir `SharedArrayBuffer`.
- **Ciclo de vida seguro:**
  - Envie `stop` e aguarde/descarte resultados obsoletos antes de iniciar nova análise na mesma instância de Worker.
  - Aplique timeout defensivo e nunca bloqueie a thread de UI se o Worker falhar ao inicializar.
- **Validação multi-solução (`RN02`):** avalie com `depth >= 14` (e `MultiPV >= 2`) para aceitar lances alternativos equivalentes quando a diferença de avaliação em relação ao melhor lance estiver dentro da tolerância vencedora.

## 2. Curva Lichess `Win%` & Classificação de Lances (`RN09`–`RN10`)

- **Normalização de Perspectiva:** converta sempre a pontuação UCI (`score cp` ou `score mate`) para a perspectiva do lado que realizou o lance antes de comparar antes/depois.
- **Conversão para `Win%` (fórmula Lichess):**
  - Para centipawns (`cp` limitado a `[-1000, 1000]` ou intervalo estável):
    `winPercent = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1)`
  - Para `mate N`: `N > 0` mapeia para `100%` (mate a favor); `N < 0` mapeia para `0%` (mate contra).
- **Perda de Vitória (`deltaWin = winBefore - winAfter`, limitada a `>= 0`):**
  - `Book` (Teoria): lance presente no livro de aberturas `CC0-1.0`.
  - `Best` (Melhor): `deltaWin <= 0.5` ou lance idêntico ao `pv[0]` da engine.
  - `!!` (Brilhante): melhor/ótimo lance envolvendo sacrifício de material que mantém/aumenta vantagem decisiva.
  - `!` (Ótimo): único lance que preserva vantagem ou vira avaliação crítica com `deltaWin <= 2`.
  - `Good` (Bom): `deltaWin <= 5`.
  - `?!` (Imprecisão): `5 < deltaWin <= 10`.
  - `?` (Erro): `10 < deltaWin <= 20`.
  - `??` (Capivarada / Blunder): `deltaWin > 20` (ou permite mate forçado adversário).
- **Precisão da Partida (`Accuracy%`) & *"Tentar Novamente"*:**
  - Calcule a precisão por lance a partir de `deltaWin` com média ponderada/harmônica por jogador (limitada entre `0` e `100`).
  - Exporte lances `?` e `??` como puzzles instantâneos com o FEN anterior ao erro e o `bestmove` como solução (`RN10`).

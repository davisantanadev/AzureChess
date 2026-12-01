---
name: chess-core-board
description: Regras e invariantes para o domínio puro de xadrez com chess.js@1.4.0 e o wrapper acessível de tabuleiro sobre react-chessboard@5.12.4 sem reflow/jank no AzureChess.
---

# Chess Core & Board (`chess.js` + `react-chessboard`)

Use esta skill ao implementar ou alterar `src/core/chess/**`, `src/contracts/**` de lances ou `src/shared/board/**`.

## 1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`)

- **Zero DOM / Zero React:** nunca importe `react`, `react-chessboard`, `window` ou `document` em `src/core/`.
- **Carregamento seguro de FEN:** `loadChessPosition(fen)` nunca deve lançar exceção para entrada malformada ou ilegal; retorne sempre `{ ok: false, code: 'INVALID_FEN', message }` em português claro.
- **Forma canônica UCI:** serialize todo lance como `from + to + (promotion ?? '')` em minúsculas (ex.: `e2e4`, `e7e8n`).
- **Promoção e subpromoção explícitas (`q`, `r`, `b`, `n`):**
  - Antes de aplicar um movimento, verifique se a peça movida é um peão atingindo a fileira `8` (Brancas) ou `1` (Pretas).
  - Se `promotion` não foi informada e o movimento é legal como promoção, retorne `{ ok: false, code: 'REQUIRES_PROMOTION', from, to }` — **nunca** force Dama silenciosamente.
- **Prioridade do evento sonoro (`ChessSoundEvent`):**
  1. `'check'` (quando `chess.isCheck()` ou `chess.isCheckmate()` após o lance)
  2. `'promote'` (quando há promoção)
  3. `'castle'` (roque curto `k` ou longo `q`)
  4. `'capture'` (captura normal ou *en passant*)
  5. `'move'` (lance silencioso)
- **Inspeção tática:** `inspectSquareDefense(fen, square)` deve listar atacantes/defensores das Brancas e das Pretas de forma determinística usando a API nativa de ataques do `chess.js`.

## 2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`)

- **Deslize fluido sem jank:** configure `animationDurationInMs: 180` (sempre entre `150ms` e `200ms`; `0` quando `prefers-reduced-motion: reduce`).
- **Híbrido fluido (*click-to-move* + *drag-and-drop*):**
  - Clicar em casa com peça da vez destaca a origem e os destinos legais.
  - Clicar novamente na **mesma casa** limpa a seleção.
  - Clicar em **outra peça aliada** troca imediatamente a origem e recalcula os destinos legais sem clique extra.
  - Clicar em destino legal (ou soltar no *drag*) chama `applyChessMove`. Se retornar `REQUIRES_PROMOTION`, abra o seletor tátil (`Dama`, `Torre`, `Bispo`, `Cavalo`) e só dispare `onMove` após a escolha.
- **Orientação e Coordenadas:** respeite `orientation` (`'white' | 'black'`) e `showCoordinates` de `useBoardPreferences()`.
- **Setas SVG e Daltonismo:** sincronize o overlay SVG com `orientation` e aplique `resolveArrowVisual(role, colorblindMode)` combinando cor Okabe-Ito + `strokeDasharray` (`none` para `good`, `8 5` para `threat`, `2 6` para `plan`).
- **Acessibilidade:** anuncie cada lance executado e estado de xeque/mate em região `role="status" aria-live="polite"`.

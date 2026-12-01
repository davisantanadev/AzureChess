# Incremento 0 ("Trilhos antes do Trem" + Graphify) & Fase 1 (Core & Tabuleiro Interativo) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar a fundação agêntica completa do AzureChess (governança, ADRs, Graphify sempre ativo, Docker PostgreSQL, CI e *Fitness Functions* verdes) junto com a Fase 1 funcional e testada (domínio `chess.js`, validador curricular Zod, Design System `"Azure Royal & Tactical"`, áudio Web Audio API e tabuleiro interativo `react-chessboard` com setas acessíveis, suporte a daltonismo e bancada de FEN).

**Architecture:** Web PWA Monólito Modular em Next.js (App Router) com Núcleo Hexagonal estrito: `src/core/` contém apenas TypeScript puro (`chess.js` + contratos/portas, sem DOM/React/Next, validado por `tsconfig.core.json` e `dependency-cruiser`), `src/shared/` expõe primitivos visuais táteis e o adaptador de tabuleiro (`react-chessboard` MIT + camada SVG de setas), `src/adapters/` implementa portas externas (`AudioSfxPort`), e `src/features/` concentra fatias verticais isoladas conectadas em `src/app/`. O repositório mantém um grafo de conhecimento vivo em `graphify-out/` atualizado por hook pós-commit.

**Tech Stack:** Node.js 22 LTS (`npm` + `package-lock.json`), Next.js 15+ (App Router, TypeScript strict), Tailwind CSS v4, `shadcn/ui` + `lucide-react`, `chess.js@^1.4.0` (`BSD-2-Clause`), `react-chessboard@^5.12.4` (`MIT`), `zod`, `vitest` + `@testing-library/react`, `dependency-cruiser`, PostgreSQL 16 (Docker Compose), GitHub Actions e `graphify`.

**Spec:** `docs/superpowers/specs/2026-11-30-azurechess-master-design.md` e `docs/superpowers/specs/2026-11-30-especificacao-original.md`

## Global Constraints

- **Licenciamento limpo p/ produto comercial:** Proibido instalar ou importar `@lichess-org/chessground` (`GPL-3.0`), `@lichess-org/chessops` (`GPL-3.0`), `maia-chess` v1 (`GPL-3.0`) ou `maia3` (`AGPL-3.0`). Usar `react-chessboard@^5.12.4` (`MIT`) e `chess.js@^1.4.0` (`BSD-2-Clause`).
- **Isolamento do Domínio (`FF-01` & `FF-02`):** Arquivos em `src/core/**` NÃO podem importar `react`, `next`, `react-chessboard`, APIs de `DOM`/`window`/`document`, nem usar `Date.now()` ou `Math.random()` diretamente.
- **Isolamento de Fatias (`FF-01`):** Uma pasta em `src/features/<slice>/` NÃO pode importar outra pasta `src/features/<other>/`, nem importar `src/adapters/` diretamente.
- **Estética e Orçamento de Viewport ("Azure Royal & Tactical"):** Marca em Azul Lápis-Lazúli (`#1CB0F6` face / `#1899D6` lip 3D), Dark Mode profundo `#131F24` / superfície `#202F36` (nunca `#000000`), verde `#58CC02` restrito a sucesso, deslize de peças em `180ms` (`150ms–200ms`), botões 3D sem *layout shift* (CLS = 0) e tela do tabuleiro cabendo em `100dvh` sem scroll vertical.
- **TDD Estrito (`desenvolvimento-agentico`):** Escrever o teste falhando antes da implementação; proibido alterar um teste existente para fazê-lo passar ou usar `.skip`/`.only`.
- **Idioma:** Documentação, UI, microcopy e mensagens de erro em português do Brasil (`pt-BR`), preservando identificadores técnicos em inglês.

## Escopo dos Planos Subsequentes (Fatiamento de Subsistemas)

1. **Plano 1 (este plano):** Incremento 0 ("Trilhos" + Graphify) + Fase 1 (Core `chess.js`, Tabuleiro Interativo, Setas/Destaques/Daltonismo, Sons e Bancada FEN).
2. **Plano 2:** Fase 2 — Motor de Lições (4 cards + validação multi-solução via Stockfish 19 Lite Worker), *Snake Path* e Currículo Seções 1–2 (`0–800 Elo`).
3. **Plano 3:** Fase 3 — Drizzle/PostgreSQL, Better Auth (*Guest* → Conta), Corações, Ofensiva, Gemas, Loja e Ligas Semanais de 30 jogadores.
4. **Plano 4:** Fase 4 — Bots Humanizados (`Maia-2` MIT + Guilda de Lápis-Lazúli), Sandbox MultiPV e *Game Review*.
5. **Plano 5:** Fase 5 — Repetição Espaçada (`ts-fsrs` / *Cofre de Erros*), Treinador de Aberturas e Seções 3–6 (`800–2000+ Elo`).

## Review Focus

1. **FEN malformado ou impossível informado pelo usuário:** `loadChessPosition(badFen)` deve retornar `{ ok: false, code: 'INVALID_FEN', message }` sem lançar exceção não tratada e mantendo o último estado válido do tabuleiro na UI *(coberto em Task 3 e Task 8)*.
2. **Promoção e subpromoção de peão (`Q`, `R`, `B`, `N`):** Mover peão para a última fileira sem informar `promotion` não deve falhar silenciosamente; o core identifica `REQUIRES_PROMOTION` e o tabuleiro abre o seletor tátil permitindo inclusive subpromoção para Cavalo (`e7e8n`) *(coberto em Task 3 e Task 7)*.
3. **Bloqueio de autoplay de áudio pelo navegador / ambiente sem Web Audio:** O adaptador de som nunca deve lançar erro nem bloquear o movimento da peça caso `AudioContext` esteja `suspended` ou ausente *(coberto em Task 6)*.
4. **Troca fluida entre clique-e-clique e *drag-and-drop*:** Clicar na própria peça já selecionada deve limpar a seleção; clicar em outra peça aliada deve trocar imediatamente a origem e recalcular os destinos legais sem exigir clique intermediário *(coberto em Task 7)*.
5. **Distinção não-cromática das setas em modo daltonismo:** Ativar `colorblindMode` deve alterar simultaneamente a cor (paleta Okabe-Ito `#1CB0F6` / `#E65100` / `#FFC800`) e o `strokeDasharray` SVG (`none` sólida p/ bom, `8 5` tracejada p/ ameaça, `2 6` pontilhada p/ plano) *(coberto em Task 7)*.

---

### Task 1: Documentação Canônica, ADRs, Skills Locais & Graphify Inicial

**Files:**
- Create: `AGENTS.md`
- Create: `CLAUDE.md`
- Create: `PRODUCT.md`
- Create: `DESIGN.md`
- Create: `docs/adr/ADR-001-arquitetura-web-pwa-core-hexagonal.md`
- Create: `docs/adr/ADR-002-licenciamento-mit-cc0-isolamento-uci.md`
- Create: `.agents/skills/chess-core-board/SKILL.md`
- Create: `.agents/skills/chess-engine-uci-review/SKILL.md`

**Interfaces:**
- Consumes: `docs/superpowers/specs/2026-11-30-azurechess-master-design.md`
- Produces: Regras canônicas de camadas (`src/core`, `src/contracts`, `src/shared`, `src/adapters`, `src/features`, `src/app`), tokens visuais oficiais em `DESIGN.md` e skills locais de xadrez consumidas pelas Tasks 2–8.

- [ ] **Step 1: Redigir `AGENTS.md`, `PRODUCT.md`, `DESIGN.md` e os dois ADRs (`ADR-001` e `ADR-002`)**

Documentar em `AGENTS.md`: estilo arquitetural (`ADR-001`), comandos oficiais (`npm run build`, `npm test`, `npm run test:arch`, `npm run typecheck`, `npm run lint`), lista de 12 skills fatiadas por fase, seção `## graphify` (consultar `graphify-out/` antes de varrer código) e bloco `## Nunca`. Documentar em `PRODUCT.md` os fluxos das 5 fases (sem PvP síncrono) e em `DESIGN.md` os tokens Light/Dark `"Azure Royal & Tactical"`, tipografia (`Fredoka`, `Nunito`, `JetBrains Mono`), botão 3D Juicy Lip e tabela de daltonismo.

- [ ] **Step 2: Criar as duas skills locais do projeto em `.agents/skills/`**

Criar `.agents/skills/chess-core-board/SKILL.md` (regras de `chess.js@1.4.0`, tratamento de promoção, coordenadas e wrapper sem *jank* sobre `react-chessboard`) e `.agents/skills/chess-engine-uci-review/SKILL.md` (isolamento GPLv3 do `stockfish-19-lite-single.wasm` via Worker UCI + curva Lichess `Win%`).

- [ ] **Step 3: Ativar integração `CLAUDE.md` do Graphify**

Run: `graphify claude install`
Expected: `CLAUDE.md` criado/atualizado com a seção `## graphify` apontando para `graphify-out/`. Acrescentar referência explícita a `@AGENTS.md` no topo do `CLAUDE.md`.

- [ ] **Step 4: Verificar integridade documental**

Run: `Test-Path AGENTS.md, CLAUDE.md, PRODUCT.md, DESIGN.md, docs/adr/ADR-001-arquitetura-web-pwa-core-hexagonal.md, docs/adr/ADR-002-licenciamento-mit-cc0-isolamento-uci.md, .agents/skills/chess-core-board/SKILL.md, .agents/skills/chess-engine-uci-review/SKILL.md`
Expected: Todas as linhas retornam `True`.

- [ ] **Step 5: Commit**

```bash
git add AGENTS.md CLAUDE.md PRODUCT.md DESIGN.md docs/ .agents/skills/
git commit -m "docs: bootstrap canonical agent docs, ADRs, design system spec, and local chess skills"
```

---

### Task 2: Trilhos antes do Trem (Bootstrap Next.js, Docker Postgres, Fitness Functions, CI & Graphify Hook)

**Files:**
- Create: `.nvmrc`
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.core.json`
- Create: `next.config.ts`
- Create: `postcss.config.mjs`
- Create: `eslint.config.mjs`
- Create: `.prettierrc`
- Create: `vitest.config.ts`
- Create: `vitest.setup.ts`
- Create: `.dependency-cruiser.cjs`
- Create: `.env.example`
- Create: `.gitignore`
- Create: `.dockerignore`
- Create: `Dockerfile`
- Create: `docker-compose.yml`
- Create: `public/manifest.webmanifest`
- Create: `.github/workflows/ci.yml`
- Test: `tests/arch/boundaries.arch.test.ts`

**Interfaces:**
- Consumes: Convenções de camadas do `AGENTS.md` (Task 1)
- Produces: Scripts `npm test`, `npm run test:arch`, `npm run typecheck`, `npm run typecheck:core`, `npm run lint`, `npm run format:check`, `npm run build` e hook pós-commit do Graphify.

- [ ] **Step 1: Escrever o teste de arquitetura e manifesto PWA (`tests/arch/boundaries.arch.test.ts`)**

```typescript
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Fitness Functions — Arquitetura e PWA (FF-01 / FF-04)', () => {
  it('mantém fronteiras limpas no dependency-cruiser sem ciclos nem vazamento no core', () => {
    const out = execFileSync(
      process.platform === 'win32' ? 'npx.cmd' : 'npx',
      ['depcruise', 'src', '--config', '.dependency-cruiser.cjs'],
      { encoding: 'utf-8' }
    );
    expect(out).not.toContain('error');
  });

  it('publica manifest.webmanifest standalone compatível com PWA e MSIX edgePWA', () => {
    const raw = readFileSync(resolve(process.cwd(), 'public/manifest.webmanifest'), 'utf-8');
    const manifest = JSON.parse(raw) as Record<string, unknown>;
    expect(manifest.name).toBe('AzureChess');
    expect(manifest.display).toBe('standalone');
    expect(manifest.background_color).toBe('#131F24');
    expect(manifest.theme_color).toBe('#1CB0F6');
  });
});
```

- [ ] **Step 2: Configurar `package.json`, instalar dependências verificadas e rodar o teste antes dos configs finais**

Inicializar `package.json` (`engines.node: ">=22.0.0"`, `.nvmrc` = `22`) com `next`, `react`, `react-dom`, `chess.js@^1.4.0`, `react-chessboard@^5.12.4`, `zod`, `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority` e devDeps (`typescript`, `tailwindcss`, `@tailwindcss/postcss`, `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `dependency-cruiser`, `eslint`, `prettier`).
Run: `npx vitest run tests/arch/boundaries.arch.test.ts`
Expected: FAIL porque `.dependency-cruiser.cjs` e `public/manifest.webmanifest` ainda não existem.

- [ ] **Step 3: Criar `.dependency-cruiser.cjs`, `tsconfig.core.json`, `public/manifest.webmanifest`, Docker (`docker-compose.yml` + `Dockerfile`) e `.github/workflows/ci.yml`**

Regras obrigatórias em `.dependency-cruiser.cjs`:
1. `core-no-framework-or-dom`: `^src/core/` proibido de importar `^src/(features|shared|adapters|app)/` ou `^(react|react-dom|next|react-chessboard|lucide-react)`.
2. `no-cross-feature`: `^src/features/([^/]+)/` proibido de importar `^src/features/(?!\1)[^/]+/`.
3. `features-no-direct-adapters`: `^src/features/` proibido de importar `^src/adapters/`.
4. `shared-no-features-or-adapters`: `^src/shared/` proibido de importar `^src/(features|adapters|app)/`.
5. `no-circular`: proíbe dependências circulares em `src/`.
Configurar `tsconfig.core.json` com `"lib": ["ES2023"]` (sem `"DOM"`) cobrindo `src/core/**/*.ts` e `src/contracts/**/*.ts`. Criar shell mínimo inicial em `src/app/layout.tsx` e `src/app/page.tsx` para o `next build` standalone passar.

- [ ] **Step 4: Rodar suíte de verificação da fundação e ativar `graphify hook install`**

Run: `npm run typecheck && npm run typecheck:core && npm run test:arch && npm run build && graphify hook install`
Expected: Todos os comandos saem com código `0` e o hook pós-commit do Graphify é instalado. Configurar `graphify-out/cache/` e `.graphify_*` temporários no `.gitignore`.

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "chore: setup Next.js PWA foundation, architecture fitness functions, Docker, CI, and Graphify hook"
```

---

### Task 3: Domínio Puro de Xadrez (`src/core/chess/` — `chess.js` Wrapper & Regras FIDE)

**Files:**
- Create: `src/core/ports/audio-port.ts`
- Create: `src/core/chess/types.ts`
- Create: `src/core/chess/chess-engine-rules.ts`
- Test: `tests/core/chess/chess-engine-rules.test.ts`

**Interfaces:**
- Consumes: `chess.js@^1.4.0`
- Produces:
  - `AudioSfxPort`: `{ play(event: ChessSoundEvent): void; setEnabled(enabled: boolean): void; isEnabled(): boolean }`
  - `ChessSoundEvent`: `'move' | 'capture' | 'check' | 'castle' | 'promote' | 'illegal' | 'lesson-correct' | 'lesson-wrong' | 'lesson-complete'`
  - `DEFAULT_START_FEN: string`
  - `loadChessPosition(fen: string): { ok: true; state: BoardPositionState } | { ok: false; code: 'INVALID_FEN'; message: string }`
  - `getLegalMovesFromSquare(fen: string, square: Square): LegalDestination[]`
  - `applyChessMove(fen: string, move: { from: Square; to: Square; promotion?: PromotionPiece } | string): ApplyMoveResult`
  - `inspectSquareDefense(fen: string, square: Square): { attackersWhite: Square[]; attackersBlack: Square[] }`

- [ ] **Step 1: Escrever os testes unitários em `tests/core/chess/chess-engine-rules.test.ts`**

Cobrir:
1. Carregamento da posição inicial (`DEFAULT_START_FEN`) e rejeição segura de FEN malformado (`"fen-invalido"` -> `{ ok: false, code: 'INVALID_FEN' }`).
2. Lance simples (`e2e4` -> som `'move'`), captura (`exd5` -> som `'capture'`), roque curto (`e1g1` -> som `'castle'`), *en passant* (`e5d6` -> `isEnPassant: true`, som `'capture'`).
3. Detecção de promoção obrigatória: mover peão branco de `e7` para `e8` sem `promotion` retorna `{ ok: false, code: 'REQUIRES_PROMOTION', from: 'e7', to: 'e8' }`; passar `promotion: 'n'` (subpromoção a Cavalo) aplica `e7e8n` com som `'promote'` (ou `'check'` se der xeque).
4. Xeque-mate em `f7` (`r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4` + `h5f7` -> `status: 'checkmate'`, `winner: 'w'`, som `'check'`).
5. Empate por afogamento (`7k/5Q2/6K1/8/8/8/8/8 b - - 0 1` -> `status: 'stalemate'`, `isDraw: true`).
6. Contagem de atacantes/defensores em `f7` (`inspectSquareDefense` retorna `['c4', 'h5']` para Brancas).

- [ ] **Step 2: Rodar o teste para confirmar que falha**

Run: `npx vitest run tests/core/chess/chess-engine-rules.test.ts`
Expected: FAIL com módulo `src/core/chess/chess-engine-rules` inexistente.

- [ ] **Step 3: Implementar `src/core/ports/audio-port.ts`, `src/core/chess/types.ts` e `src/core/chess/chess-engine-rules.ts`**

Usar exclusivamente `Chess` de `chess.js` sem qualquer dependência de DOM. Priorizar som `'check'` quando o lance resulta em xeque ou mate, seguido de `'promote'`, `'castle'`, `'capture'` e `'move'`. Normalizar `uci` sempre em `from + to + (promotion ?? '')`.

- [ ] **Step 4: Rodar os testes de domínio e o typecheck estrito sem DOM**

Run: `npx vitest run tests/core/chess/chess-engine-rules.test.ts && npm run typecheck:core`
Expected: PASS em todos os casos e `0` erros no `tsconfig.core.json`.

- [ ] **Step 5: Commit**

```bash
git add src/core/ tests/core/
git commit -m "feat(core): add pure FIDE chess rules engine, move sound classification, and tactical Square inspector"
```

---

### Task 4: Contrato Curricular & Fitness Function de Integridade de Exercícios (`FF-03`)

**Files:**
- Create: `src/contracts/curriculum-schema.ts`
- Create: `src/core/curriculum/validate-exercise.ts`
- Create: `content/curriculum/samples/ex_tactic_mate_f7_001.json`
- Test: `tests/arch/curriculum-integrity.arch.test.ts`

**Interfaces:**
- Consumes: `loadChessPosition`, `applyChessMove` de `src/core/chess/chess-engine-rules.ts` (Task 3)
- Produces:
  - `ExerciseSchema` (Zod) correspondendo ao JSON da Especificação Seção 5.2 (`exercise_id`, `lesson_id`, `type`, `elo_rating`, `fen`, `orientation`, `tutor_prompt`, `solution_uci`, `arrows`, `hints`, `feedback_success`, `feedback_error`, `concept_tags`)
  - `validateExerciseIntegrity(input: unknown): { ok: true; exercise: Exercise } | { ok: false; errors: string[] }`

- [ ] **Step 1: Escrever o teste de integridade curricular (`tests/arch/curriculum-integrity.arch.test.ts`)**

Testar:
1. Aceita o arquivo real `content/curriculum/samples/ex_tactic_mate_f7_001.json` (`h5f7` mate em 1).
2. Rejeita JSON com `fen` ilegal.
3. Rejeita JSON onde um lance em `solution_uci` (ex.: `"h5h8"` atravessando peças) é ilegal na posição `fen`.
4. Rejeita `arrows` com casa fora de `a1..h8`.
5. Varre automaticamente todos os arquivos `content/curriculum/**/*.json` garantindo IDs únicos e zero erros.

- [ ] **Step 2: Rodar o teste para confirmar que falha**

Run: `npx vitest run tests/arch/curriculum-integrity.arch.test.ts`
Expected: FAIL com `src/core/curriculum/validate-exercise` inexistente.

- [ ] **Step 3: Implementar `src/contracts/curriculum-schema.ts`, `src/core/curriculum/validate-exercise.ts` e `content/curriculum/samples/ex_tactic_mate_f7_001.json`**

Mapear cores semânticas de seta (`"green" | "red" | "yellow"` na spec -> aceitas e normalizadas para os papéis `'good' | 'threat' | 'plan'`). Validar cada lance de `solution_uci` contra `applyChessMove`.

- [ ] **Step 4: Rodar os testes de arquitetura e `typecheck:core`**

Run: `npm run test:arch && npm run typecheck:core`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/contracts/ src/core/curriculum/ content/curriculum/ tests/arch/curriculum-integrity.arch.test.ts
git commit -m "feat(curriculum): add Zod exercise contract and CI chess integrity fitness function"
```

---

### Task 5: Design System `"Azure Royal & Tactical"`, Provedor de Tema/Acessibilidade & `JuicyButton`

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx`
- Create: `src/shared/lib/cn.ts`
- Create: `src/shared/design-system/juicy-button.tsx`
- Create: `src/shared/design-system/board-preferences-context.tsx`
- Test: `tests/shared/juicy-button.test.tsx`

**Interfaces:**
- Consumes: Tokens de `DESIGN.md` (Task 1)
- Produces:
  - `JuicyButton`: props `variant?: 'primary' | 'success' | 'danger' | 'gold' | 'outline' | 'option'`, `size?: 'sm' | 'md' | 'lg'`, `selected?: boolean` + atributos nativos `<button>`
  - `BoardPreferencesProvider` & `useBoardPreferences()`: `{ theme: 'light' | 'dark'; showCoordinates: boolean; colorblindMode: boolean; soundEnabled: boolean; inputMode: 'both' | 'click' | 'drag'; toggleTheme(): void; setShowCoordinates(v: boolean): void; setColorblindMode(v: boolean): void; setSoundEnabled(v: boolean): void; setInputMode(m: 'both' | 'click' | 'drag'): void }`

- [ ] **Step 1: Escrever o teste de `JuicyButton` e `BoardPreferencesProvider` (`tests/shared/juicy-button.test.tsx`)**

Verificar:
1. Renderização acessível das variantes `primary`, `success`, `danger`, `gold`, `outline` e `option`.
2. Pressionar `Space` ou `Enter` com foco ativa `data-pressed="true"` no `keyDown` e limpa no `keyUp` (física `fakeActive` extraída do Duolingo via REA) e dispara `onClick`.
3. Estado `disabled` bloqueia `onClick` e não ativa `data-pressed`.
4. `BoardPreferencesProvider` sincroniza `data-theme="dark|light"` e `data-colorblind="true|false"` em `document.documentElement` e persiste em `localStorage`.

- [ ] **Step 2: Rodar o teste para confirmar que falha**

Run: `npx vitest run tests/shared/juicy-button.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar tokens em `src/app/globals.css`, fontes Google (`Fredoka`, `Nunito`, `JetBrains Mono`) em `src/app/layout.tsx`, `JuicyButton` e `BoardPreferencesProvider`**

Configurar todos os tokens `--ac-*` Light/Dark exatamente como especificados no `DESIGN.md` e a classe `.btn-juicy` com compensação de `4px` sem CLS e suporte a `@media (prefers-reduced-motion: reduce)`.

- [ ] **Step 4: Rodar os testes de UI e fronteiras**

Run: `npx vitest run tests/shared/juicy-button.test.tsx && npm run test:arch`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/globals.css src/app/layout.tsx src/shared/ tests/shared/juicy-button.test.tsx
git commit -m "feat(design-system): implement Azure Royal tokens, 3D JuicyButton, and accessibility preferences"
```

---

### Task 6: Motor de Áudio Baixa Latência (`src/adapters/audio-sfx/web-audio-sfx-adapter.ts`)

**Files:**
- Create: `src/adapters/audio-sfx/web-audio-sfx-adapter.ts`
- Test: `tests/adapters/web-audio-sfx-adapter.test.ts`

**Interfaces:**
- Consumes: `AudioSfxPort`, `ChessSoundEvent` de `src/core/ports/audio-port.ts` (Task 3)
- Produces: `createWebAudioSfxAdapter(audioContextFactory?: () => AudioContext | null): AudioSfxPort`

- [ ] **Step 1: Escrever o teste do adaptador de som (`tests/adapters/web-audio-sfx-adapter.test.ts`)**

Testar com mock leve de `AudioContext`:
1. Toca timbres distintos para `'move'`, `'capture'`, `'check'`, `'castle'`, `'promote'`, `'lesson-correct'` (acorde ascendente), `'lesson-wrong'` e `'lesson-complete'` (fanfarra).
2. Chama `ctx.resume()` automaticamente se `ctx.state === 'suspended'`, capturando rejeição de autoplay sem lançar erro.
3. Quando `setEnabled(false)`, nenhuma chamada de oscilador/ganho é disparada.
4. Quando `audioContextFactory` retorna `null` (SSR ou browser sem Web Audio), `play(...)` é *no-op* seguro sem exceção.

- [ ] **Step 2: Rodar o teste para confirmar que falha**

Run: `npx vitest run tests/adapters/web-audio-sfx-adapter.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `src/adapters/audio-sfx/web-audio-sfx-adapter.ts`**

Sintetizar envelopes curtos e agradáveis estilo peças de madeira/acordes EdTech via Web Audio API (`OscillatorNode` + `GainNode` + filtro passa-baixa para impacto tátil das peças e tríade maior para acerto/fanfarra), 100% livre de arquivos externos bloqueantes e zero latência.

- [ ] **Step 4: Rodar testes do adaptador**

Run: `npx vitest run tests/adapters/web-audio-sfx-adapter.test.ts && npm run test:arch`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/adapters/audio-sfx/ tests/adapters/web-audio-sfx-adapter.test.ts
git commit -m "feat(audio): add zero-latency Web Audio SFX adapter with autoplay guard"
```

---

### Task 7: Tabuleiro Interativo Acessível (`src/shared/board/interactive-chessboard.tsx`)

**Files:**
- Create: `src/shared/board/arrow-palette.ts`
- Create: `src/shared/board/interactive-chessboard.tsx`
- Test: `tests/shared/interactive-chessboard.test.tsx`

**Interfaces:**
- Consumes: `chess-engine-rules.ts` (Task 3), `AudioSfxPort` (Task 3), `useBoardPreferences()` (Task 5), `react-chessboard@^5.12.4`
- Produces:
  - `resolveArrowVisual(role: 'good' | 'threat' | 'plan', colorblindMode: boolean): { stroke: string; dashArray?: string; label: string }`
  - `InteractiveChessboard` com props:
    - `fen: string`
    - `orientation?: 'white' | 'black'`
    - `arrows?: BoardArrow[]`
    - `highlights?: SquareHighlight[]`
    - `interactive?: boolean`
    - `audioPort?: AudioSfxPort`
    - `onMove?: (result: Extract<ApplyMoveResult, { ok: true }>) => void`

- [ ] **Step 1: Escrever os testes de `InteractiveChessboard` e `arrow-palette` (`tests/shared/interactive-chessboard.test.tsx`)**

Cobrir os itens do *Review Focus*:
1. `resolveArrowVisual` alterna entre paleta padrão (`#58CC02` / `#FF4B4B` / `#FFC800`) e paleta Okabe-Ito daltonismo (`#1CB0F6` sólida / `#E65100` tracejada `8 5` / `#FFC800` pontilhada `2 6`).
2. Clique-e-clique completo: clicar em `e2` destaca os destinos legais (`e3`, `e4`); clicar novamente em `e2` limpa a seleção; clicar em `d2` troca imediatamente a seleção para `d2` (`d3`, `d4`); clicar em `d4` executa `d2d4`, invoca `onMove` e anuncia o lance na região `aria-live="polite"`.
3. Promoção e subpromoção: na posição `8/4P2k/8/8/8/8/8/4K3 w - - 0 1`, mover `e7 -> e8` abre o diálogo de promoção (`Dama`, `Torre`, `Bispo`, `Cavalo`); escolher `Cavalo` dispara `onMove` com `uci: 'e7e8n'`.
4. Renderização SVG das setas táticas com `data-arrow-role` e `stroke-dasharray` corretos.

- [ ] **Step 2: Rodar o teste para confirmar que falha**

Run: `npx vitest run tests/shared/interactive-chessboard.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar `arrow-palette.ts` e `interactive-chessboard.tsx`**

Configurar `react-chessboard` com `animationDurationInMs: 180`, casas Azure Slate (`#EEF6FA` / `#4A89B8`), destaque de último lance (`rgba(132, 216, 255, 0.42)`), seleção (`rgba(255, 200, 0, 0.50)`), rei em xeque radial `#FF4B4B`, overlay SVG sincronizado com a orientação (`white`/`black`) para setas com `strokeDasharray` real, modal tátil de promoção e região `role="status" aria-live="polite"`.

- [ ] **Step 4: Rodar os testes do tabuleiro e fronteiras**

Run: `npx vitest run tests/shared/interactive-chessboard.test.tsx && npm run test:arch`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/shared/board/ tests/shared/interactive-chessboard.test.tsx
git commit -m "feat(board): implement accessible interactive chessboard with colorblind arrows and promotion dialog"
```

---

### Task 8: Bancada Interativa da Fase 1 (`BoardWorkbench`), Rota `/design-system` & Grafo Graphify Vivo

**Files:**
- Create: `src/features/board-workbench/preset-positions.ts`
- Create: `src/features/board-workbench/board-workbench.tsx`
- Modify: `src/app/page.tsx`
- Create: `src/app/design-system/page.tsx`
- Test: `tests/features/board-workbench.test.tsx`

**Interfaces:**
- Consumes: `InteractiveChessboard` (Task 7), `JuicyButton` e `BoardPreferencesProvider` (Task 5), `loadChessPosition` (Task 3), `ex_tactic_mate_f7_001.json` (Task 4), `createWebAudioSfxAdapter` injetado a partir de `src/app/page.tsx` (respeitando `FF-01`: `features` não importa `adapters` direto!).
- Produces: Aplicação Web PWA da Fase 1 completa em `/` e catálogo visual auditável em `/design-system`, além do grafo completo `graphify-out/` do repositório.

- [ ] **Step 1: Escrever o teste de integração da bancada (`tests/features/board-workbench.test.tsx`)**

Verificar:
1. Renderiza os presets pedagógicos (Posição Inicial, Mate em `f7` com setas guiadas verdes, Subpromoção Tática, *En Passant* e Afogamento).
2. Selecionar o preset "Mate do Pastor (`f7`)" atualiza o tabuleiro e exibe o balão do tutor **Pipo, o Escudeiro** com as setas em `c4->f7` e `h5->f7`.
3. Colar um FEN inválido no campo de carregamento exibe alerta amigável em `pt-BR` sem apagar a posição atual do tabuleiro (*Review Focus #1*).
4. Alternar os controles de Coordenadas, Modo Daltonismo, Inverter Tabuleiro e Som reflete imediatamente na UI.

- [ ] **Step 2: Rodar o teste para confirmar que falha**

Run: `npx vitest run tests/features/board-workbench.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar `preset-positions.ts`, `board-workbench.tsx`, `src/app/page.tsx` e `src/app/design-system/page.tsx`**

Em `src/app/page.tsx` (Composition Root), instanciar `createWebAudioSfxAdapter()` via `AudioSfxPort` e injetar em `<BoardWorkbench audioPort={audioPort} />`. Em `/design-system`, exibir todas as variantes do `JuicyButton`, paleta `"Azure Royal & Tactical"`, tipografia tripla, setas padrão vs daltonismo e estados de feedback.

- [ ] **Step 4: Rodar verificação ponta a ponta + construir o grafo completo do repositório com Graphify**

Run: `npm run format:check && npm run lint && npm run typecheck && npm run typecheck:core && npm run test:arch && npm test && npm run build`
Expected: `100% PASS` em todos os gates e build Next.js concluído sem avisos. Em seguida, executar o pipeline `graphify` sobre a raiz `d:\AzureChess` gerando `graphify-out/graph.json`, `graphify-out/GRAPH_REPORT.md` e `graphify-out/graph.html`.

- [ ] **Step 5: Commit final da Fase 1**

```bash
git add .
git commit -m "feat(phase-1): deliver interactive FEN board workbench, design-system catalog, and project knowledge graph"
```

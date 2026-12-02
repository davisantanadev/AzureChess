# Graph Report - AzureChess  (2026-12-01)

## Corpus Check
- 121 files · ~49,076 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 7, .example 1, .webmanifest 1)

## Summary
- 621 nodes · 1197 edges · 30 communities (25 shown, 5 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 47 edges (avg confidence: 0.9)
- Token cost: 10,200 input · 4,100 output

## Graph Freshness
- Built from commit: `aecba499`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AzureChess
- interactive-chessboard.tsx
- Motor de Micro-Lições e Exercícios Interativos
- core/index.ts
- board-preferences-context.tsx
- AGENTS.md — AzureChess
- interactive-chessboard.tsx
- ci.yml
- contracts/index.ts
- compilerOptions
- web-audio-sfx-adapter.ts
- compilerOptions
- postgres
- dependencies
- devDependencies
- package.json
- scripts
- eslint
- Engine UCI Isolada & Game Review Determinístico
- trail-catalog.arch.test.ts
- interactive-chessboard.test.tsx
- CLAUDE.md
- 3. Escopo Completo da Fase 2
- design-system/page.tsx
- next
- useBoardPreferences
- postcss.config.mjs
- @vitejs/plugin-react
- @testing-library/jest-dom
- jsdom@^31.0.1

## God Nodes (most connected - your core abstractions)
1. `InteractiveChessboard()` - 27 edges
2. `compilerOptions` - 20 edges
3. `applyChessMove()` - 19 edges
4. `BoardWorkbench()` - 18 edges
5. `compilerOptions` - 17 edges
6. `vitest` - 17 edges
7. `AudioSfxPort` - 16 edges
8. `BoardPreferencesProvider()` - 16 edges
9. `loadChessPosition()` - 14 edges
10. `useBoardPreferences()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Arquitetura (Núcleo Hexagonal + Fatias Verticais)` --references--> `AudioSfxPort`  [INFERRED]
  AGENTS.md → src/core/ports/audio-port.ts
- `1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`)` --references--> `ChessSoundEvent`  [INFERRED]
  .agents/skills/chess-core-board/SKILL.md → src/core/ports/audio-port.ts
- `Bloco 3 — Feature `lesson-player` (`src/features/lesson-player/`) (PR 2.4)` --references--> `createWebAudioSfxAdapter()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/adapters/audio-sfx/web-audio-sfx-adapter.ts
- `2. Invariantes Arquiteturais Inegociáveis` --references--> `validateExerciseIntegrity()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/core/curriculum/validate-exercise.ts
- `Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1)` --references--> `BoardWorkbench()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/features/board-workbench/board-workbench.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Commercial-Safe MIT/BSD/CC0 & Isolated-UCI Chess Stack** — docs_superpowers_specs_2026_11_30_azurechess_master_design_adr_002_license_audit, docs_superpowers_specs_2026_11_30_azurechess_master_design_react_chessboard_mit, docs_superpowers_specs_2026_11_30_azurechess_master_design_chess_js_bsd, docs_superpowers_specs_2026_11_30_azurechess_master_design_stockfish_19_uci_worker, docs_superpowers_specs_2026_11_30_azurechess_master_design_maia2_mit_bots [EXTRACTED 1.00]
- **Pre-Feature Architecture & Quality Fitness Functions (FF-01 to FF-05)** — docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_01_02_core_boundaries, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_03_curriculum_integrity, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_04_05_bundle_test_guards, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_2_foundation_rails_ci, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_4_curriculum_validator [EXTRACTED 1.00]
- **Stack Client-Side de Tabuleiro Interativo e Motor de Xadrez** — docs_superpowers_specs_2026_11_30_especificacao_original_chessground, docs_superpowers_specs_2026_11_30_especificacao_original_chess_js, docs_superpowers_specs_2026_11_30_especificacao_original_stockfish_js, docs_superpowers_specs_2026_11_30_especificacao_original_motor_licoes_interativas, docs_superpowers_specs_2026_11_30_especificacao_original_tabuleiro_sandbox, docs_superpowers_specs_2026_11_30_especificacao_original_elenco_bots_humanizados [EXTRACTED 1.00]
- **Ciclo de Retenção, Gamificação e Revisão Estilo Duolingo** — docs_superpowers_specs_2026_11_30_especificacao_original_snake_path, docs_superpowers_specs_2026_11_30_especificacao_original_coracoes_energia, docs_superpowers_specs_2026_11_30_especificacao_original_ofensiva_streaks, docs_superpowers_specs_2026_11_30_especificacao_original_ligas_xp, docs_superpowers_specs_2026_11_30_especificacao_original_gemas_loja_missoes, docs_superpowers_specs_2026_11_30_especificacao_original_revisao_inteligente_srs [EXTRACTED 1.00]
- **Phase 1 Interactive Board Vertical Slice (Core, Design System, Audio, Board & Workbench)** — docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_3_chess_core, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_5_juicy_design_system, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_6_web_audio_sfx, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_7_interactive_chessboard, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_8_board_workbench [EXTRACTED 1.00]

## Communities (30 total, 5 thin omitted)

### Community 0 - "AzureChess"
Cohesion: 0.18
Nodes (21): Implementation Plan 1: Increment 0 (Rails + Graphify) & Phase 1 Board, Task 1: Canonical Docs (AGENTS/CLAUDE/PRODUCT/DESIGN), ADRs & Local Skills, Task 2: Next.js 15 PWA Bootstrap, Docker Postgres, Fitness Functions & Graphify Hook, Task 3: Pure FIDE Chess Core (src/core/chess & AudioSfxPort), Task 4: Zod ExerciseSchema & FF-03 Curriculum Integrity Validator, Task 5: Azure Royal CSS Tokens, BoardPreferencesProvider & JuicyButton, Task 6: Zero-Latency Web Audio SFX Adapter (web-audio-sfx-adapter), Task 7: Accessible InteractiveChessboard, SVG Arrow Palette & Promotion Dialog (+13 more)

### Community 1 - "interactive-chessboard.tsx"
Cohesion: 0.19
Nodes (13): lucide-react@^1.85.0, lucide-react, react, @testing-library/react, isActivationKey(), JuicyButton, JuicyButtonProps, JuicyButtonSize (+5 more)

### Community 2 - "Motor de Micro-Lições e Exercícios Interativos"
Cohesion: 0.17
Nodes (16): chess.js (Validação de Regras, FEN e PGN), chessground (Interface de Tabuleiro Interativo), Currículo Pedagógico em 6 Seções (0–2000+ Elo), Elenco de Bots Escalonados (250–2400+ Elo) e Tutores, Schema JSON de Exercício (FEN, UCI, Setas e Dicas), Revisão Pós-Partida Automática (Game Review), Economia de Gemas, Loja e Missões Diárias, Ligas Semanais de Xadrez e XP (+8 more)

### Community 3 - "core/index.ts"
Cohesion: 0.07
Nodes (68): O que já está pronto e testado (Fase 1 — 65/65 testes passando), AlternativeMoveValidatorPort, Exercise, applyChessMove(), applyCoordinateMove(), buildMoveSuccess(), classifyMoveSound(), compareSquares() (+60 more)

### Community 4 - "board-preferences-context.tsx"
Cohesion: 0.06
Nodes (25): fredoka, jetbrainsMono, metadata, nunito, RootLayout(), BoardInputMode, BoardInputModeSchema, BoardPreferencesContext (+17 more)

### Community 5 - "AGENTS.md — AzureChess"
Cohesion: 0.05
Nodes (33): AGENTS.md — AzureChess, Arquitetura (Núcleo Hexagonal + Fatias Verticais), Comandos, graphify, Nunca, Referências Externas, Skills por Fase, This is NOT the Next.js you know (+25 more)

### Community 6 - "interactive-chessboard.tsx"
Cohesion: 0.11
Nodes (27): Square, BOARD_STYLE, buildArrowPathD(), buildSquareHighlightStyle(), DARK_NOTATION_STYLE, DARK_SQUARE_STYLE, describeSquare(), DROP_SQUARE_STYLE (+19 more)

### Community 7 - "ci.yml"
Cohesion: 0.09
Nodes (22): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+14 more)

### Community 8 - "contracts/index.ts"
Cohesion: 0.05
Nodes (53): zod@^4.6.7, vitest, zod, cloneSnapshot(), createLocalTrailProgressAdapter(), LocalTrailProgressAdapterOptions, resolveDefaultStorage(), StorageLike (+45 more)

### Community 9 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+14 more)

### Community 10 - "web-audio-sfx-adapter.ts"
Cohesion: 0.06
Nodes (30): createWebAudioSfxAdapter(), ensureContext(), scheduleTone(), SOUND_RECIPES, ToneSpec, HomePage(), WorkbenchRoot(), ApplyMoveSuccess (+22 more)

### Community 11 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, baseUrl, esModuleInterop, isolatedModules, lib, module, moduleResolution, noEmit (+11 more)

### Community 12 - "postgres"
Cohesion: 0.11
Nodes (18): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, container_name (+10 more)

### Community 13 - "dependencies"
Cohesion: 0.14
Nodes (14): dependencies, chess.js@^1.4.0, class-variance-authority@^0.7.1, clsx@^2.1.1, react@^19.3.1, react-chessboard@^5.12.4, react-dom@^19.3.1, tailwind-merge@^3.7.2 (+6 more)

### Community 14 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, @tailwindcss/postcss@^4.3.5, @testing-library/react@^16.3.3, @testing-library/user-event@^14.6.13, @types/node@^24.19.4, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@^5.9.3 (+9 more)

### Community 15 - "package.json"
Cohesion: 0.15
Nodes (12): dependency-cruiser@^18.9.0, prettier@^3.10.1, tailwindcss@^4.3.5, engines, node, name, private, type (+4 more)

### Community 16 - "scripts"
Cohesion: 0.18
Nodes (11): scripts, build, dev, format, format:check, lint, start, test (+3 more)

### Community 17 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9.39.5, eslint-config-next@^16.4.6, eslint, eslint-config-next

### Community 18 - "Engine UCI Isolada & Game Review Determinístico"
Cohesion: 0.50
Nodes (3): 1. Isolamento GPLv3 & Protocolo UCI (`ADR-002`), 2. Curva Lichess `Win%` & Classificação de Lances (`RN09`–`RN10`), Engine UCI Isolada & Game Review Determinístico

### Community 19 - "trail-catalog.arch.test.ts"
Cohesion: 0.10
Nodes (16): ExerciseSchema, validateTrailCatalog(), collectJsonFiles(), checkCatalog(), collectGroups(), collectJsonFiles(), CURRICULUM_ROOT, ExerciseEntry (+8 more)

### Community 20 - "interactive-chessboard.test.tsx"
Cohesion: 0.19
Nodes (11): Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1), BoardPreferencesProvider(), readRawPreferences(), ControlledBoard(), dragSquareToSquare(), getDraggableOnSquare(), getSquareCenter(), Harness() (+3 more)

### Community 22 - "3. Escopo Completo da Fase 2"
Cohesion: 0.14
Nodes (13): 1.1 Contratos em `src/contracts/`, 1.2 Máquina de Estados da Sessão de Lição (`src/core/curriculum/lesson-session.ts`), 1.3 Motor da Trilha Linear & Placement Test (`src/core/curriculum/trail-progress.ts`), 1. Pré-requisitos & Contexto Atual do Repositório, 2. Invariantes Arquiteturais Inegociáveis, 3. Escopo Completo da Fase 2, 4. Plano de PRs Graduais Recomendado (5 PRs Pequenas), 5. Gate Obrigatório de Verificação Antes de Cada PR (+5 more)

### Community 23 - "design-system/page.tsx"
Cohesion: 0.17
Nodes (14): DesignSystemToolbar(), ARROW_ROLES, ArrowPreviewSvg(), BUTTON_SIZES, BUTTON_VARIANTS, COLOR_TOKENS, ColorTokenItem, DesignSystemPage() (+6 more)

### Community 24 - "next"
Cohesion: 0.50
Nodes (3): nextConfig, next@^16.4.6, next

### Community 25 - "useBoardPreferences"
Cohesion: 0.29
Nodes (6): 1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`), 2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`), Chess Core & Board (`chess.js` + `react-chessboard`), useBoardPreferences(), Probe(), PreferencesHarness()

## Knowledge Gaps
- **2 isolated node(s):** `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 233 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `contracts/index.ts` to `interactive-chessboard.tsx`, `core/index.ts`, `board-preferences-context.tsx`, `web-audio-sfx-adapter.ts`, `devDependencies`, `package.json`, `trail-catalog.arch.test.ts`, `interactive-chessboard.test.tsx`, `useBoardPreferences`, `@vitejs/plugin-react`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `InteractiveChessboard()` (e.g. with `Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1)` and `O que já está pronto e testado (Fase 1 — 65/65 testes passando)`) actually correct?**
  _`InteractiveChessboard()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `core/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06550632911392405 - nodes in this community are weakly interconnected._
- **Why does `AudioSfxPort` connect `web-audio-sfx-adapter.ts` to `core/index.ts`, `interactive-chessboard.test.tsx`, `AGENTS.md — AzureChess`, `interactive-chessboard.tsx`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `applyChessMove()` (e.g. with `2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`)` and `O que já está pronto e testado (Fase 1 — 65/65 testes passando)`) actually correct?**
  _`applyChessMove()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `board-preferences-context.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06342780026990553 - nodes in this community are weakly interconnected._
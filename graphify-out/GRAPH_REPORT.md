# Graph Report - AzureChess  (2026-12-01)

## Corpus Check
- 56 files · ~36,221 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 7, .example 1, .webmanifest 1)

## Summary
- 517 nodes · 935 edges · 31 communities (24 shown, 7 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.9)
- Token cost: 10,200 input · 4,100 output

## Graph Freshness
- Built from commit: `0ef0f9cc`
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
- curriculum-schema.ts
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
- layout.tsx
- interactive-chessboard.test.tsx
- CLAUDE.md
- 3. Escopo Completo da Fase 2
- vitest
- @types/react@^19.3.3
- BoardPreferencesProvider
- postcss.config.mjs
- BoardPreferencesContextValue
- zod
- tailwindcss@^4.3.5
- @types/node@^24.19.4

## God Nodes (most connected - your core abstractions)
1. `InteractiveChessboard()` - 27 edges
2. `compilerOptions` - 20 edges
3. `BoardWorkbench()` - 17 edges
4. `compilerOptions` - 17 edges
5. `AudioSfxPort` - 16 edges
6. `BoardPreferencesProvider()` - 16 edges
7. `applyChessMove()` - 15 edges
8. `useBoardPreferences()` - 14 edges
9. `AzureChess` - 14 edges
10. `JuicyButton` - 13 edges

## Surprising Connections (you probably didn't know these)
- `Arquitetura (Núcleo Hexagonal + Fatias Verticais)` --references--> `AudioSfxPort`  [INFERRED]
  AGENTS.md → src/core/ports/audio-port.ts
- `Bloco 3 — Feature `lesson-player` (`src/features/lesson-player/`) (PR 2.4)` --references--> `createWebAudioSfxAdapter()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/adapters/audio-sfx/web-audio-sfx-adapter.ts
- `2. Invariantes Arquiteturais Inegociáveis` --references--> `validateExerciseIntegrity()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/core/curriculum/validate-exercise.ts
- `Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1)` --references--> `InteractiveChessboard()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/shared/board/interactive-chessboard.tsx
- `O que já está pronto e testado (Fase 1 — 65/65 testes passando)` --references--> `InteractiveChessboard()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/shared/board/interactive-chessboard.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Commercial-Safe MIT/BSD/CC0 & Isolated-UCI Chess Stack** — docs_superpowers_specs_2026_11_30_azurechess_master_design_adr_002_license_audit, docs_superpowers_specs_2026_11_30_azurechess_master_design_react_chessboard_mit, docs_superpowers_specs_2026_11_30_azurechess_master_design_chess_js_bsd, docs_superpowers_specs_2026_11_30_azurechess_master_design_stockfish_19_uci_worker, docs_superpowers_specs_2026_11_30_azurechess_master_design_maia2_mit_bots [EXTRACTED 1.00]
- **Pre-Feature Architecture & Quality Fitness Functions (FF-01 to FF-05)** — docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_01_02_core_boundaries, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_03_curriculum_integrity, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_04_05_bundle_test_guards, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_2_foundation_rails_ci, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_4_curriculum_validator [EXTRACTED 1.00]
- **Stack Client-Side de Tabuleiro Interativo e Motor de Xadrez** — docs_superpowers_specs_2026_11_30_especificacao_original_chessground, docs_superpowers_specs_2026_11_30_especificacao_original_chess_js, docs_superpowers_specs_2026_11_30_especificacao_original_stockfish_js, docs_superpowers_specs_2026_11_30_especificacao_original_motor_licoes_interativas, docs_superpowers_specs_2026_11_30_especificacao_original_tabuleiro_sandbox, docs_superpowers_specs_2026_11_30_especificacao_original_elenco_bots_humanizados [EXTRACTED 1.00]
- **Ciclo de Retenção, Gamificação e Revisão Estilo Duolingo** — docs_superpowers_specs_2026_11_30_especificacao_original_snake_path, docs_superpowers_specs_2026_11_30_especificacao_original_coracoes_energia, docs_superpowers_specs_2026_11_30_especificacao_original_ofensiva_streaks, docs_superpowers_specs_2026_11_30_especificacao_original_ligas_xp, docs_superpowers_specs_2026_11_30_especificacao_original_gemas_loja_missoes, docs_superpowers_specs_2026_11_30_especificacao_original_revisao_inteligente_srs [EXTRACTED 1.00]
- **Phase 1 Interactive Board Vertical Slice (Core, Design System, Audio, Board & Workbench)** — docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_3_chess_core, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_5_juicy_design_system, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_6_web_audio_sfx, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_7_interactive_chessboard, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_8_board_workbench [EXTRACTED 1.00]

## Communities (31 total, 7 thin omitted)

### Community 0 - "AzureChess"
Cohesion: 0.18
Nodes (21): Implementation Plan 1: Increment 0 (Rails + Graphify) & Phase 1 Board, Task 1: Canonical Docs (AGENTS/CLAUDE/PRODUCT/DESIGN), ADRs & Local Skills, Task 2: Next.js 15 PWA Bootstrap, Docker Postgres, Fitness Functions & Graphify Hook, Task 3: Pure FIDE Chess Core (src/core/chess & AudioSfxPort), Task 4: Zod ExerciseSchema & FF-03 Curriculum Integrity Validator, Task 5: Azure Royal CSS Tokens, BoardPreferencesProvider & JuicyButton, Task 6: Zero-Latency Web Audio SFX Adapter (web-audio-sfx-adapter), Task 7: Accessible InteractiveChessboard, SVG Arrow Palette & Promotion Dialog (+13 more)

### Community 1 - "interactive-chessboard.tsx"
Cohesion: 0.06
Nodes (38): lucide-react, react, @testing-library/react, @testing-library/user-event, DesignSystemToolbar(), ARROW_ROLES, ArrowPreviewSvg(), BUTTON_SIZES (+30 more)

### Community 2 - "Motor de Micro-Lições e Exercícios Interativos"
Cohesion: 0.17
Nodes (16): chess.js (Validação de Regras, FEN e PGN), chessground (Interface de Tabuleiro Interativo), Currículo Pedagógico em 6 Seções (0–2000+ Elo), Elenco de Bots Escalonados (250–2400+ Elo) e Tutores, Schema JSON de Exercício (FEN, UCI, Setas e Dicas), Revisão Pós-Partida Automática (Game Review), Economia de Gemas, Loja e Missões Diárias, Ligas Semanais de Xadrez e XP (+8 more)

### Community 3 - "core/index.ts"
Cohesion: 0.09
Nodes (48): 1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`), 2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`), Chess Core & Board (`chess.js` + `react-chessboard`), O que já está pronto e testado (Fase 1 — 65/65 testes passando), applyChessMove(), applyCoordinateMove(), buildMoveSuccess(), classifyMoveSound() (+40 more)

### Community 4 - "board-preferences-context.tsx"
Cohesion: 0.15
Nodes (13): BoardInputMode, BoardInputModeSchema, BoardPreferencesContext, BoardPreferencesState, emitStorageChange(), FALLBACK_PREFERENCES, getDefaultState(), parseStoredPreferences() (+5 more)

### Community 5 - "AGENTS.md — AzureChess"
Cohesion: 0.05
Nodes (33): AGENTS.md — AzureChess, Arquitetura (Núcleo Hexagonal + Fatias Verticais), Comandos, graphify, Nunca, Referências Externas, Skills por Fase, This is NOT the Next.js you know (+25 more)

### Community 6 - "interactive-chessboard.tsx"
Cohesion: 0.10
Nodes (29): Square, ARROW_VISUAL_MAP, ArrowVisualSpec, BOARD_STYLE, buildArrowPathD(), buildSquareHighlightStyle(), DARK_NOTATION_STYLE, DARK_SQUARE_STYLE (+21 more)

### Community 7 - "ci.yml"
Cohesion: 0.09
Nodes (22): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+14 more)

### Community 8 - "curriculum-schema.ts"
Cohesion: 0.15
Nodes (12): ARROW_COLOR_TO_ROLE, ArrowColorSchema, ArrowRoleSchema, Exercise, EXERCISE_TYPES, ExerciseArrowInputSchema, ExerciseInput, ExerciseSchema (+4 more)

### Community 9 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+14 more)

### Community 10 - "web-audio-sfx-adapter.ts"
Cohesion: 0.14
Nodes (10): createWebAudioSfxAdapter(), ensureContext(), scheduleTone(), SOUND_RECIPES, ToneSpec, HomePage(), WorkbenchRoot(), RecordedFilter (+2 more)

### Community 11 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, baseUrl, esModuleInterop, isolatedModules, lib, module, moduleResolution, noEmit (+11 more)

### Community 12 - "postgres"
Cohesion: 0.11
Nodes (18): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, container_name (+10 more)

### Community 13 - "dependencies"
Cohesion: 0.11
Nodes (18): nextConfig, dependencies, chess.js@^1.4.0, class-variance-authority@^0.7.1, clsx@^2.1.1, lucide-react@^1.85.0, next@^16.4.6, react@^19.3.1 (+10 more)

### Community 14 - "devDependencies"
Cohesion: 0.12
Nodes (15): devDependencies, dependency-cruiser@^18.9.0, prettier@^3.10.1, @testing-library/jest-dom@^8.0.0, @testing-library/react@^16.3.3, @testing-library/user-event@^14.6.13, @types/react-dom@^19.3.0, typescript@^5.9.3 (+7 more)

### Community 15 - "package.json"
Cohesion: 0.18
Nodes (10): jsdom@^31.0.1, @tailwindcss/postcss@^4.3.5, engines, node, name, private, type, version (+2 more)

### Community 16 - "scripts"
Cohesion: 0.18
Nodes (11): scripts, build, dev, format, format:check, lint, start, test (+3 more)

### Community 17 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9.39.5, eslint-config-next@^16.4.6, eslint, eslint-config-next

### Community 18 - "Engine UCI Isolada & Game Review Determinístico"
Cohesion: 0.50
Nodes (3): 1. Isolamento GPLv3 & Protocolo UCI (`ADR-002`), 2. Curva Lichess `Win%` & Classificação de Lances (`RN09`–`RN10`), Engine UCI Isolada & Game Review Determinístico

### Community 19 - "layout.tsx"
Cohesion: 0.18
Nodes (10): fredoka, jetbrainsMono, metadata, nunito, RootLayout(), BOOLEAN_FIELDS, ENUM_FIELDS, getPreferencesBootstrapScript() (+2 more)

### Community 20 - "interactive-chessboard.test.tsx"
Cohesion: 0.19
Nodes (5): dragSquareToSquare(), getDraggableOnSquare(), getSquareCenter(), OrientationHarness(), PreferencesControls()

### Community 22 - "3. Escopo Completo da Fase 2"
Cohesion: 0.14
Nodes (13): 1.1 Contratos em `src/contracts/`, 1.2 Máquina de Estados da Sessão de Lição (`src/core/curriculum/lesson-session.ts`), 1.3 Motor da Trilha Linear & Placement Test (`src/core/curriculum/trail-progress.ts`), 1. Pré-requisitos & Contexto Atual do Repositório, 2. Invariantes Arquiteturais Inegociáveis, 3. Escopo Completo da Fase 2, 4. Plano de PRs Graduais Recomendado (5 PRs Pequenas), 5. Gate Obrigatório de Verificação Antes de Cada PR (+5 more)

### Community 23 - "vitest"
Cohesion: 0.40
Nodes (4): @vitejs/plugin-react@^6.3.0, vitest@^5.1.2, @vitejs/plugin-react, vitest

### Community 25 - "BoardPreferencesProvider"
Cohesion: 0.29
Nodes (7): Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1), BoardPreferencesProvider(), readRawPreferences(), subscribeToPreferencesStorage(), ControlledBoard(), Harness(), Resettable()

## Knowledge Gaps
- **2 isolated node(s):** `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 214 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AudioSfxPort` connect `core/index.ts` to `interactive-chessboard.tsx`, `AGENTS.md — AzureChess`, `interactive-chessboard.tsx`, `web-audio-sfx-adapter.ts`, `interactive-chessboard.test.tsx`?**
  _High betweenness centrality (0.111) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `InteractiveChessboard()` (e.g. with `Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1)` and `O que já está pronto e testado (Fase 1 — 65/65 testes passando)`) actually correct?**
  _`InteractiveChessboard()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `interactive-chessboard.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.061581920903954805 - nodes in this community are weakly interconnected._
- **Why does `Arquitetura (Núcleo Hexagonal + Fatias Verticais)` connect `AGENTS.md — AzureChess` to `core/index.ts`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Should `core/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08633879781420765 - nodes in this community are weakly interconnected._
- **Should `AGENTS.md — AzureChess` be split into smaller, more focused modules?**
  _Cohesion score 0.05263157894736842 - nodes in this community are weakly interconnected._
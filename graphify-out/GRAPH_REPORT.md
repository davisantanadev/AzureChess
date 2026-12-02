# Graph Report - AzureChess  (2026-12-02)

## Corpus Check
- 142 files · ~57,297 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 7, .example 1, .webmanifest 1)

## Summary
- 766 nodes · 1517 edges · 44 communities (36 shown, 8 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 47 edges (avg confidence: 0.9)
- Token cost: 10,200 input · 4,100 output

## Graph Freshness
- Built from commit: `8dd7fd19`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AzureChess
- vitest
- Motor de Micro-Lições e Exercícios Interativos
- core/index.ts
- board-preferences-context.tsx
- AGENTS.md — AzureChess
- local-trail-progress-adapter.ts
- ci.yml
- contracts/index.ts
- compilerOptions
- trail-view.tsx
- compilerOptions
- postgres
- trail-progress.ts
- package.json
- curriculum-schema.ts
- scripts
- trail-schema.test.ts
- Engine UCI Isolada & Game Review Determinístico
- interactive-chessboard.test.tsx
- fakeStorage
- CLAUDE.md
- board-workbench.tsx
- lesson-player.tsx
- interactive-chessboard.tsx
- lesson-player.test.tsx
- postcss.config.mjs
- 3. Escopo Completo da Fase 2
- JuicyButton
- design-system/page.tsx
- devDependencies
- dependencies
- eslint
- next
- layout.tsx
- prettier@^3.10.1
- cn
- lesson-player-root.tsx
- useBoardPreferences
- LessonPlayer
- vite@^8.4.0
- BoardPreferencesContextValue
- jsdom@^31.0.1
- @testing-library/user-event

## God Nodes (most connected - your core abstractions)
1. `InteractiveChessboard()` - 29 edges
2. `vitest` - 24 edges
3. `react` - 20 edges
4. `compilerOptions` - 20 edges
5. `applyChessMove()` - 19 edges
6. `BoardWorkbench()` - 18 edges
7. `BoardPreferencesProvider()` - 18 edges
8. `compilerOptions` - 17 edges
9. `JuicyButton` - 17 edges
10. `AudioSfxPort` - 16 edges

## Surprising Connections (you probably didn't know these)
- `Arquitetura (Núcleo Hexagonal + Fatias Verticais)` --references--> `AudioSfxPort`  [INFERRED]
  AGENTS.md → src/core/ports/audio-port.ts
- `1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`)` --references--> `ChessSoundEvent`  [INFERRED]
  .agents/skills/chess-core-board/SKILL.md → src/core/ports/audio-port.ts
- `Bloco 3 — Feature `lesson-player` (`src/features/lesson-player/`) (PR 2.4)` --references--> `createWebAudioSfxAdapter()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/adapters/audio-sfx/web-audio-sfx-adapter.ts
- `Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1)` --references--> `BoardWorkbench()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/features/board-workbench/board-workbench.tsx
- `Decisão` --references--> `AudioSfxPort`  [INFERRED]
  docs/adr/ADR-001-arquitetura-web-pwa-core-hexagonal.md → src/core/ports/audio-port.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Commercial-Safe MIT/BSD/CC0 & Isolated-UCI Chess Stack** — docs_superpowers_specs_2026_11_30_azurechess_master_design_adr_002_license_audit, docs_superpowers_specs_2026_11_30_azurechess_master_design_react_chessboard_mit, docs_superpowers_specs_2026_11_30_azurechess_master_design_chess_js_bsd, docs_superpowers_specs_2026_11_30_azurechess_master_design_stockfish_19_uci_worker, docs_superpowers_specs_2026_11_30_azurechess_master_design_maia2_mit_bots [EXTRACTED 1.00]
- **Pre-Feature Architecture & Quality Fitness Functions (FF-01 to FF-05)** — docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_01_02_core_boundaries, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_03_curriculum_integrity, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_04_05_bundle_test_guards, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_2_foundation_rails_ci, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_4_curriculum_validator [EXTRACTED 1.00]
- **Stack Client-Side de Tabuleiro Interativo e Motor de Xadrez** — docs_superpowers_specs_2026_11_30_especificacao_original_chessground, docs_superpowers_specs_2026_11_30_especificacao_original_chess_js, docs_superpowers_specs_2026_11_30_especificacao_original_stockfish_js, docs_superpowers_specs_2026_11_30_especificacao_original_motor_licoes_interativas, docs_superpowers_specs_2026_11_30_especificacao_original_tabuleiro_sandbox, docs_superpowers_specs_2026_11_30_especificacao_original_elenco_bots_humanizados [EXTRACTED 1.00]
- **Ciclo de Retenção, Gamificação e Revisão Estilo Duolingo** — docs_superpowers_specs_2026_11_30_especificacao_original_snake_path, docs_superpowers_specs_2026_11_30_especificacao_original_coracoes_energia, docs_superpowers_specs_2026_11_30_especificacao_original_ofensiva_streaks, docs_superpowers_specs_2026_11_30_especificacao_original_ligas_xp, docs_superpowers_specs_2026_11_30_especificacao_original_gemas_loja_missoes, docs_superpowers_specs_2026_11_30_especificacao_original_revisao_inteligente_srs [EXTRACTED 1.00]
- **Phase 1 Interactive Board Vertical Slice (Core, Design System, Audio, Board & Workbench)** — docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_3_chess_core, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_5_juicy_design_system, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_6_web_audio_sfx, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_7_interactive_chessboard, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_8_board_workbench [EXTRACTED 1.00]

## Communities (44 total, 8 thin omitted)

### Community 0 - "AzureChess"
Cohesion: 0.18
Nodes (21): Implementation Plan 1: Increment 0 (Rails + Graphify) & Phase 1 Board, Task 1: Canonical Docs (AGENTS/CLAUDE/PRODUCT/DESIGN), ADRs & Local Skills, Task 2: Next.js 15 PWA Bootstrap, Docker Postgres, Fitness Functions & Graphify Hook, Task 3: Pure FIDE Chess Core (src/core/chess & AudioSfxPort), Task 4: Zod ExerciseSchema & FF-03 Curriculum Integrity Validator, Task 5: Azure Royal CSS Tokens, BoardPreferencesProvider & JuicyButton, Task 6: Zero-Latency Web Audio SFX Adapter (web-audio-sfx-adapter), Task 7: Accessible InteractiveChessboard, SVG Arrow Palette & Promotion Dialog (+13 more)

### Community 1 - "vitest"
Cohesion: 0.07
Nodes (40): @vitejs/plugin-react@^6.3.0, @vitejs/plugin-react, vitest, getLessonPlayerData(), getPlacementPlayerData(), listLessonIds(), listPlacementSectionIds(), loadExercisesById() (+32 more)

### Community 2 - "Motor de Micro-Lições e Exercícios Interativos"
Cohesion: 0.17
Nodes (16): chess.js (Validação de Regras, FEN e PGN), chessground (Interface de Tabuleiro Interativo), Currículo Pedagógico em 6 Seções (0–2000+ Elo), Elenco de Bots Escalonados (250–2400+ Elo) e Tutores, Schema JSON de Exercício (FEN, UCI, Setas e Dicas), Revisão Pós-Partida Automática (Game Review), Economia de Gemas, Loja e Missões Diárias, Ligas Semanais de Xadrez e XP (+8 more)

### Community 3 - "core/index.ts"
Cohesion: 0.06
Nodes (79): 1. Pré-requisitos & Contexto Atual do Repositório, 2. Invariantes Arquiteturais Inegociáveis, 4. Plano de PRs Graduais Recomendado (5 PRs Pequenas), 5. Gate Obrigatório de Verificação Antes de Cada PR, O que já está pronto e testado (Fase 1 — 65/65 testes passando), Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code), AlternativeMoveValidatorPort, applyChessMove() (+71 more)

### Community 4 - "board-preferences-context.tsx"
Cohesion: 0.13
Nodes (14): BoardInputMode, BoardInputModeSchema, BoardPreferencesContext, BoardPreferencesState, emitStorageChange(), FALLBACK_PREFERENCES, getDefaultState(), parseStoredPreferences() (+6 more)

### Community 5 - "AGENTS.md — AzureChess"
Cohesion: 0.05
Nodes (34): AGENTS.md — AzureChess, Arquitetura (Núcleo Hexagonal + Fatias Verticais), Comandos, graphify, Nunca, Referências Externas, Skills por Fase, This is NOT the Next.js you know (+26 more)

### Community 6 - "local-trail-progress-adapter.ts"
Cohesion: 0.17
Nodes (9): cloneSnapshot(), createLocalTrailProgressAdapter(), LocalTrailProgressAdapterOptions, resolveDefaultStorage(), StorageLike, TRAIL_PROGRESS_STORAGE_KEY, TrailProgressPort, TrailProgressSnapshot (+1 more)

### Community 7 - "ci.yml"
Cohesion: 0.09
Nodes (22): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+14 more)

### Community 8 - "contracts/index.ts"
Cohesion: 0.16
Nodes (17): Exercise, LessonPlayerTutor, EloRange, exerciseIdsSchema, LessonDefinition, LessonDefinitionSchema, LessonNodeStatus, orderSchema (+9 more)

### Community 9 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+14 more)

### Community 10 - "trail-view.tsx"
Cohesion: 0.07
Nodes (16): TrailViewProps, createProgressStore(), onVisibility(), refresh(), EMPTY_SNAPSHOT, FlatNode, isDone(), nodeColors() (+8 more)

### Community 11 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, baseUrl, esModuleInterop, isolatedModules, lib, module, moduleResolution, noEmit (+11 more)

### Community 12 - "postgres"
Cohesion: 0.11
Nodes (18): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, container_name (+10 more)

### Community 13 - "trail-progress.ts"
Cohesion: 0.24
Nodes (11): SectionDefinition, applyPlacementTestResult(), completeLesson(), computeLessonStatuses(), createEmptyTrailProgress(), FlatLesson, flattenLessons(), throwing (+3 more)

### Community 14 - "package.json"
Cohesion: 0.18
Nodes (10): @types/react@^19.3.3, typescript@^5.9.3, engines, node, name, private, type, version (+2 more)

### Community 15 - "curriculum-schema.ts"
Cohesion: 0.17
Nodes (11): zod@^4.6.7, zod, ARROW_COLOR_TO_ROLE, ArrowColorSchema, ArrowRoleSchema, EXERCISE_TYPES, ExerciseArrowInputSchema, ExerciseInput (+3 more)

### Community 16 - "scripts"
Cohesion: 0.18
Nodes (11): scripts, build, dev, format, format:check, lint, start, test (+3 more)

### Community 17 - "trail-schema.test.ts"
Cohesion: 0.53
Nodes (5): EloRangeSchema, makeLesson(), makeSection(), Mutable, section2()

### Community 18 - "Engine UCI Isolada & Game Review Determinístico"
Cohesion: 0.50
Nodes (3): 1. Isolamento GPLv3 & Protocolo UCI (`ADR-002`), 2. Curva Lichess `Win%` & Classificação de Lances (`RN09`–`RN10`), Engine UCI Isolada & Game Review Determinístico

### Community 19 - "interactive-chessboard.test.tsx"
Cohesion: 0.19
Nodes (11): Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1), BoardPreferencesProvider(), readRawPreferences(), ControlledBoard(), dragSquareToSquare(), getDraggableOnSquare(), getSquareCenter(), Harness() (+3 more)

### Community 22 - "board-workbench.tsx"
Cohesion: 0.05
Nodes (25): createWebAudioSfxAdapter(), ensureContext(), scheduleTone(), SOUND_RECIPES, ToneSpec, HomePage(), WorkbenchRoot(), AudioSfxPort (+17 more)

### Community 23 - "lesson-player.tsx"
Cohesion: 0.13
Nodes (3): lucide-react@^1.85.0, lucide-react, AnswerPosition

### Community 24 - "interactive-chessboard.tsx"
Cohesion: 0.13
Nodes (24): BOARD_STYLE, buildArrowPathD(), buildSquareHighlightStyle(), DARK_NOTATION_STYLE, DARK_SQUARE_STYLE, describeSquare(), DROP_SQUARE_STYLE, formatMoveAnnouncement() (+16 more)

### Community 25 - "lesson-player.test.tsx"
Cohesion: 0.11
Nodes (14): LessonPlayerData, LessonPlayerPorts, LessonPlayerProps, blunder, choice, choice2, createAudio(), createProgressPort() (+6 more)

### Community 27 - "3. Escopo Completo da Fase 2"
Cohesion: 0.25
Nodes (8): 1.1 Contratos em `src/contracts/`, 1.2 Máquina de Estados da Sessão de Lição (`src/core/curriculum/lesson-session.ts`), 1.3 Motor da Trilha Linear & Placement Test (`src/core/curriculum/trail-progress.ts`), 3. Escopo Completo da Fase 2, Bloco 1 — Contratos & Domínio Puro do Motor de Lições e Trilha (PR 2.2), Bloco 2 — Currículo Real das Seções 1 e 2 (`0–800 Elo`) Validado por `FF-03` (PR 2.3), Bloco 3 — Feature `lesson-player` (`src/features/lesson-player/`) (PR 2.4), Bloco 4 — Feature `trail` ("Snake Path") & Navegação Global (PR 2.5)

### Community 28 - "JuicyButton"
Cohesion: 0.29
Nodes (9): react, isActivationKey(), JuicyButton, JuicyButtonProps, JuicyButtonSize, JuicyButtonVariant, juicyButtonVariants, SIZES (+1 more)

### Community 29 - "design-system/page.tsx"
Cohesion: 0.15
Nodes (14): DesignSystemToolbar(), ARROW_ROLES, ArrowPreviewSvg(), BUTTON_SIZES, BUTTON_VARIANTS, COLOR_TOKENS, ColorTokenItem, DesignSystemPage() (+6 more)

### Community 30 - "devDependencies"
Cohesion: 0.13
Nodes (14): devDependencies, dependency-cruiser@^18.9.0, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @testing-library/jest-dom@^8.0.0, @types/node@^24.19.4, @types/react-dom@^19.3.0, vitest@^5.1.2 (+6 more)

### Community 31 - "dependencies"
Cohesion: 0.14
Nodes (14): dependencies, chess.js@^1.4.0, class-variance-authority@^0.7.1, clsx@^2.1.1, react@^19.3.1, react-chessboard@^5.12.4, react-dom@^19.3.1, tailwind-merge@^3.7.2 (+6 more)

### Community 32 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9.39.5, eslint-config-next@^16.4.6, eslint, eslint-config-next

### Community 33 - "next"
Cohesion: 0.50
Nodes (3): nextConfig, next@^16.4.6, next

### Community 34 - "layout.tsx"
Cohesion: 0.18
Nodes (10): fredoka, jetbrainsMono, metadata, nunito, RootLayout(), BOOLEAN_FIELDS, ENUM_FIELDS, getPreferencesBootstrapScript() (+2 more)

### Community 36 - "cn"
Cohesion: 0.23
Nodes (7): LessonCompleteScreen(), LessonCompleteScreenProps, AppNav(), isActive(), NAV_ITEMS, cn(), pathnameMock

### Community 37 - "lesson-player-root.tsx"
Cohesion: 0.35
Nodes (5): TrailRoot(), AprenderPage(), metadata, getTrailProgressPort(), resetTrailProgressPortForTests()

### Community 38 - "useBoardPreferences"
Cohesion: 0.22
Nodes (8): 1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`), 2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`), Chess Core & Board (`chess.js` + `react-chessboard`), @testing-library/react@^16.3.3, @testing-library/react, useBoardPreferences(), Probe(), PreferencesHarness()

### Community 39 - "LessonPlayer"
Cohesion: 0.22
Nodes (4): ChoiceList(), ExitDialog(), LessonPlayer(), handleMove()

## Knowledge Gaps
- **2 isolated node(s):** `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 304 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `layout.tsx`, `core/index.ts`, `cn`, `lesson-player-root.tsx`, `useBoardPreferences`, `trail-view.tsx`, `trail-progress.ts`, `package.json`, `trail-schema.test.ts`, `interactive-chessboard.test.tsx`, `board-workbench.tsx`, `lesson-player.test.tsx`, `JuicyButton`, `devDependencies`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `InteractiveChessboard()` (e.g. with `Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1)` and `O que já está pronto e testado (Fase 1 — 65/65 testes passando)`) actually correct?**
  _`InteractiveChessboard()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `vitest` be split into smaller, more focused modules?**
  _Cohesion score 0.06594071385359952 - nodes in this community are weakly interconnected._
- **Why does `AudioSfxPort` connect `board-workbench.tsx` to `interactive-chessboard.tsx`, `interactive-chessboard.test.tsx`, `core/index.ts`, `AGENTS.md — AzureChess`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `applyChessMove()` (e.g. with `2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`)` and `O que já está pronto e testado (Fase 1 — 65/65 testes passando)`) actually correct?**
  _`applyChessMove()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `core/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.055900621118012424 - nodes in this community are weakly interconnected._
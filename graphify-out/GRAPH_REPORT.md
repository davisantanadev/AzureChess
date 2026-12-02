# Graph Report - AzureChess  (2026-12-02)

## Corpus Check
- 159 files · ~68,441 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 7, .example 1, .webmanifest 1)

## Summary
- 895 nodes · 1917 edges · 49 communities (41 shown, 8 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 52 edges (avg confidence: 0.9)
- Token cost: 10,200 input · 4,100 output

## Graph Freshness
- Built from commit: `01bc862c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AzureChess
- vitest
- Motor de Micro-Lições e Exercícios Interativos
- types.ts
- board-preferences-context.tsx
- AGENTS.md — AzureChess
- TrailProgressPort
- ci.yml
- contracts/index.ts
- compilerOptions
- trail-view.tsx
- compilerOptions
- postgres
- core/index.ts
- package.json
- curriculum-schema.ts
- scripts
- contracts/index.ts
- Engine UCI Isolada & Game Review Determinístico
- interactive-chessboard.test.tsx
- board-workbench.tsx
- CLAUDE.md
- board-workbench.test.tsx
- lesson-session.ts
- interactive-chessboard.tsx
- lesson-player.test.tsx
- postcss.config.mjs
- 3. Escopo Completo da Fase 2
- JuicyButton
- design-system/page.tsx
- devDependencies
- dependencies
- eslint
- TrailProgressSnapshot
- layout.tsx
- Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code)
- LessonSummary
- fs-curriculum-repository.ts
- useBoardPreferences
- lesson-player.tsx
- validate-exercise.ts
- BoardPreferencesContextValue
- jsdom@^31.0.1
- league-repository-port.ts
- createWebAudioSfxAdapter
- lesson-session.test.ts
- @testing-library/jest-dom
- @testing-library/react

## God Nodes (most connected - your core abstractions)
1. `vitest` - 31 edges
2. `InteractiveChessboard()` - 29 edges
3. `LessonPlayer()` - 20 edges
4. `react` - 20 edges
5. `compilerOptions` - 20 edges
6. `BoardWorkbench()` - 19 edges
7. `applyChessMove()` - 19 edges
8. `AudioSfxPort` - 18 edges
9. `BoardPreferencesProvider()` - 18 edges
10. `compilerOptions` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Arquitetura (Núcleo Hexagonal + Fatias Verticais)` --references--> `AudioSfxPort`  [INFERRED]
  AGENTS.md → src/core/ports/audio-port.ts
- `1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`)` --references--> `ChessSoundEvent`  [INFERRED]
  .agents/skills/chess-core-board/SKILL.md → src/core/ports/audio-port.ts
- `Bloco 3 — Feature `lesson-player` (`src/features/lesson-player/`) (PR 2.4)` --references--> `createWebAudioSfxAdapter()`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/adapters/audio-sfx/web-audio-sfx-adapter.ts
- `2. Invariantes Arquiteturais Inegociáveis` --references--> `ClockPort`  [INFERRED]
  docs/superpowers/plans/2026-12-02-fase-3-gamificacao-auth-banco-handoff-claude.md → src/contracts/clock-port.ts
- `4. Plano de PRs Graduais Recomendado (Todas contra `main`)` --references--> `ClockPort`  [INFERRED]
  docs/superpowers/plans/2026-12-02-fase-3-gamificacao-auth-banco-handoff-claude.md → src/contracts/clock-port.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Commercial-Safe MIT/BSD/CC0 & Isolated-UCI Chess Stack** — docs_superpowers_specs_2026_11_30_azurechess_master_design_adr_002_license_audit, docs_superpowers_specs_2026_11_30_azurechess_master_design_react_chessboard_mit, docs_superpowers_specs_2026_11_30_azurechess_master_design_chess_js_bsd, docs_superpowers_specs_2026_11_30_azurechess_master_design_stockfish_19_uci_worker, docs_superpowers_specs_2026_11_30_azurechess_master_design_maia2_mit_bots [EXTRACTED 1.00]
- **Pre-Feature Architecture & Quality Fitness Functions (FF-01 to FF-05)** — docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_01_02_core_boundaries, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_03_curriculum_integrity, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_04_05_bundle_test_guards, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_2_foundation_rails_ci, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_4_curriculum_validator [EXTRACTED 1.00]
- **Stack Client-Side de Tabuleiro Interativo e Motor de Xadrez** — docs_superpowers_specs_2026_11_30_especificacao_original_chessground, docs_superpowers_specs_2026_11_30_especificacao_original_chess_js, docs_superpowers_specs_2026_11_30_especificacao_original_stockfish_js, docs_superpowers_specs_2026_11_30_especificacao_original_motor_licoes_interativas, docs_superpowers_specs_2026_11_30_especificacao_original_tabuleiro_sandbox, docs_superpowers_specs_2026_11_30_especificacao_original_elenco_bots_humanizados [EXTRACTED 1.00]
- **Ciclo de Retenção, Gamificação e Revisão Estilo Duolingo** — docs_superpowers_specs_2026_11_30_especificacao_original_snake_path, docs_superpowers_specs_2026_11_30_especificacao_original_coracoes_energia, docs_superpowers_specs_2026_11_30_especificacao_original_ofensiva_streaks, docs_superpowers_specs_2026_11_30_especificacao_original_ligas_xp, docs_superpowers_specs_2026_11_30_especificacao_original_gemas_loja_missoes, docs_superpowers_specs_2026_11_30_especificacao_original_revisao_inteligente_srs [EXTRACTED 1.00]
- **Phase 1 Interactive Board Vertical Slice (Core, Design System, Audio, Board & Workbench)** — docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_3_chess_core, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_5_juicy_design_system, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_6_web_audio_sfx, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_7_interactive_chessboard, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_8_board_workbench [EXTRACTED 1.00]

## Communities (49 total, 8 thin omitted)

### Community 0 - "AzureChess"
Cohesion: 0.18
Nodes (21): Implementation Plan 1: Increment 0 (Rails + Graphify) & Phase 1 Board, Task 1: Canonical Docs (AGENTS/CLAUDE/PRODUCT/DESIGN), ADRs & Local Skills, Task 2: Next.js 15 PWA Bootstrap, Docker Postgres, Fitness Functions & Graphify Hook, Task 3: Pure FIDE Chess Core (src/core/chess & AudioSfxPort), Task 4: Zod ExerciseSchema & FF-03 Curriculum Integrity Validator, Task 5: Azure Royal CSS Tokens, BoardPreferencesProvider & JuicyButton, Task 6: Zero-Latency Web Audio SFX Adapter (web-audio-sfx-adapter), Task 7: Accessible InteractiveChessboard, SVG Arrow Palette & Promotion Dialog (+13 more)

### Community 1 - "vitest"
Cohesion: 0.05
Nodes (30): @vitejs/plugin-react@^6.3.0, @vitejs/plugin-react, vitest, ExerciseSchema, validateTrailCatalog(), fakeStorage(), throwing, collectJsonFiles() (+22 more)

### Community 2 - "Motor de Micro-Lições e Exercícios Interativos"
Cohesion: 0.17
Nodes (16): chess.js (Validação de Regras, FEN e PGN), chessground (Interface de Tabuleiro Interativo), Currículo Pedagógico em 6 Seções (0–2000+ Elo), Elenco de Bots Escalonados (250–2400+ Elo) e Tutores, Schema JSON de Exercício (FEN, UCI, Setas e Dicas), Revisão Pós-Partida Automática (Game Review), Economia de Gemas, Loja e Missões Diárias, Ligas Semanais de Xadrez e XP (+8 more)

### Community 3 - "types.ts"
Cohesion: 0.13
Nodes (26): O que já está pronto e testado (Fase 1 — 65/65 testes passando), applyChessMove(), applyCoordinateMove(), buildMoveSuccess(), classifyMoveSound(), compareSquares(), extractBoardState(), getLegalMovesFromSquare() (+18 more)

### Community 4 - "board-preferences-context.tsx"
Cohesion: 0.13
Nodes (14): BoardInputMode, BoardInputModeSchema, BoardPreferencesContext, BoardPreferencesState, emitStorageChange(), FALLBACK_PREFERENCES, getDefaultState(), parseStoredPreferences() (+6 more)

### Community 5 - "AGENTS.md — AzureChess"
Cohesion: 0.05
Nodes (34): AGENTS.md — AzureChess, Arquitetura (Núcleo Hexagonal + Fatias Verticais), Comandos, graphify, Nunca, Referências Externas, Skills por Fase, This is NOT the Next.js you know (+26 more)

### Community 7 - "ci.yml"
Cohesion: 0.09
Nodes (22): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+14 more)

### Community 8 - "contracts/index.ts"
Cohesion: 0.11
Nodes (18): EloRange, EloRangeSchema, exerciseIdsSchema, LessonDefinitionSchema, orderSchema, PlacementTest, PlacementTestSchema, SectionDefinitionSchema (+10 more)

### Community 9 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+14 more)

### Community 10 - "trail-view.tsx"
Cohesion: 0.06
Nodes (36): cloneSnapshot(), createLocalTrailProgressAdapter(), LocalTrailProgressAdapterOptions, resolveDefaultStorage(), StorageLike, TRAIL_PROGRESS_STORAGE_KEY, TrailRoot(), getTrailProgressPort() (+28 more)

### Community 11 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, baseUrl, esModuleInterop, isolatedModules, lib, module, moduleResolution, noEmit (+11 more)

### Community 12 - "postgres"
Cohesion: 0.11
Nodes (18): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, container_name (+10 more)

### Community 13 - "core/index.ts"
Cohesion: 0.06
Nodes (57): DEFAULT_STREAK_TIMEZONE, ExerciseIntegrityResult, assertValidNow(), awardPracticeHeart(), computeRegeneratedHearts(), consumeHeart(), ConsumeHeartResult, DEFAULT_HEART_REFILL_COST_GEMS (+49 more)

### Community 14 - "package.json"
Cohesion: 0.15
Nodes (12): @testing-library/user-event@^14.6.13, @types/node@^24.19.4, @types/react-dom@^19.3.0, engines, node, name, private, type (+4 more)

### Community 15 - "curriculum-schema.ts"
Cohesion: 0.12
Nodes (15): ARROW_COLOR_TO_ROLE, ArrowColorSchema, ArrowRoleSchema, Exercise, EXERCISE_TYPES, ExerciseArrowInputSchema, ExerciseInput, ExerciseType (+7 more)

### Community 16 - "scripts"
Cohesion: 0.18
Nodes (11): scripts, build, dev, format, format:check, lint, start, test (+3 more)

### Community 17 - "contracts/index.ts"
Cohesion: 0.14
Nodes (26): BOARD_THEME_IDS, BoardThemeId, BoardThemeIdSchema, COHORT_MAX_SIZE, DEFAULT_BOARD_THEME, DEFAULT_LEAGUE_TIER, GamificationProfileSchema, LEAGUE_TIERS (+18 more)

### Community 18 - "Engine UCI Isolada & Game Review Determinístico"
Cohesion: 0.50
Nodes (3): 1. Isolamento GPLv3 & Protocolo UCI (`ADR-002`), 2. Curva Lichess `Win%` & Classificação de Lances (`RN09`–`RN10`), Engine UCI Isolada & Game Review Determinístico

### Community 19 - "interactive-chessboard.test.tsx"
Cohesion: 0.19
Nodes (11): Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1), BoardPreferencesProvider(), readRawPreferences(), ControlledBoard(), dragSquareToSquare(), getDraggableOnSquare(), getSquareCenter(), Harness() (+3 more)

### Community 20 - "board-workbench.tsx"
Cohesion: 0.12
Nodes (19): DEFAULT_START_FEN, ApplyMoveSuccess, BoardArrow, BoardOrientation, PieceColor, SquareHighlight, BoardWorkbench(), buildMovePairRows() (+11 more)

### Community 22 - "board-workbench.test.tsx"
Cohesion: 0.13
Nodes (8): SOUND_RECIPES, ToneSpec, AudioSfxPort, ChessSoundEvent, BoardWorkbenchProps, RecordedFilter, RecordedGain, RecordedOscillator

### Community 23 - "lesson-session.ts"
Cohesion: 0.14
Nodes (19): AlternativeMoveValidatorPort, evaluateMoveAnswer(), getPresentedPosition(), LessonCard, LessonCardStatus, LessonFeedbackSound, LessonProgress, LessonRetry (+11 more)

### Community 24 - "interactive-chessboard.tsx"
Cohesion: 0.11
Nodes (27): Square, BOARD_STYLE, buildArrowPathD(), buildSquareHighlightStyle(), DARK_NOTATION_STYLE, DARK_SQUARE_STYLE, describeSquare(), DROP_SQUARE_STYLE (+19 more)

### Community 25 - "lesson-player.test.tsx"
Cohesion: 0.15
Nodes (11): blunder, choice, choice2, createAudio(), createProgressPort(), guided, playMove, playUci() (+3 more)

### Community 27 - "3. Escopo Completo da Fase 2"
Cohesion: 0.25
Nodes (8): 1.1 Contratos em `src/contracts/`, 1.2 Máquina de Estados da Sessão de Lição (`src/core/curriculum/lesson-session.ts`), 1.3 Motor da Trilha Linear & Placement Test (`src/core/curriculum/trail-progress.ts`), 3. Escopo Completo da Fase 2, Bloco 1 — Contratos & Domínio Puro do Motor de Lições e Trilha (PR 2.2), Bloco 2 — Currículo Real das Seções 1 e 2 (`0–800 Elo`) Validado por `FF-03` (PR 2.3), Bloco 3 — Feature `lesson-player` (`src/features/lesson-player/`) (PR 2.4), Bloco 4 — Feature `trail` ("Snake Path") & Navegação Global (PR 2.5)

### Community 28 - "JuicyButton"
Cohesion: 0.26
Nodes (10): react, ChoiceList(), isActivationKey(), JuicyButton, JuicyButtonProps, JuicyButtonSize, JuicyButtonVariant, juicyButtonVariants (+2 more)

### Community 29 - "design-system/page.tsx"
Cohesion: 0.13
Nodes (18): DesignSystemToolbar(), ARROW_ROLES, ArrowPreviewSvg(), BUTTON_SIZES, BUTTON_VARIANTS, COLOR_TOKENS, ColorTokenItem, DesignSystemPage() (+10 more)

### Community 30 - "devDependencies"
Cohesion: 0.12
Nodes (16): devDependencies, dependency-cruiser@^18.9.0, prettier@^3.10.1, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/react@^19.3.3, typescript@^5.9.3, vite@^8.4.0 (+8 more)

### Community 31 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, chess.js@^1.4.0, class-variance-authority@^0.7.1, clsx@^2.1.1, lucide-react@^1.85.0, next@^16.4.6, react@^19.3.1, react-chessboard@^5.12.4 (+8 more)

### Community 32 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9.39.5, eslint-config-next@^16.4.6, eslint, eslint-config-next

### Community 33 - "TrailProgressSnapshot"
Cohesion: 0.19
Nodes (12): EconomicEventInput, EconomicEventResult, EconomicMutation, EconomicMutationFailure, EconomicMutationSuccess, EconomicState, GamificationProfileDefaults, GamificationRepositoryPort (+4 more)

### Community 34 - "layout.tsx"
Cohesion: 0.18
Nodes (10): fredoka, jetbrainsMono, metadata, nunito, RootLayout(), BOOLEAN_FIELDS, ENUM_FIELDS, getPreferencesBootstrapScript() (+2 more)

### Community 35 - "Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code)"
Cohesion: 0.15
Nodes (12): 0. Pré-requisito Obrigatório de Git Antes de Iniciar a Fase 3, 2. Invariantes Arquiteturais Inegociáveis, 3. Escopo Completo da Fase 3, 4. Plano de PRs Graduais Recomendado (Todas contra `main`), 5. Gate Obrigatório de Verificação Antes de Cada PR, Bloco 1 — Domínio Puro de Gamificação (`src/contracts/` + `src/core/gamification/`) (PR 3.1), Bloco 2 — PostgreSQL 16 + Drizzle ORM & Repositórios Transacionais (PR 3.2), Bloco 3 — Better Auth (*Guest-First → Conta*) & APIs Protegidas (PR 3.3) (+4 more)

### Community 36 - "LessonSummary"
Cohesion: 0.33
Nodes (6): 1. Contexto Atual do Repositório (Pós-Fase 2 — 244/244 Testes Verdes), Pontos de extensão já preparados na Fase 2, Skills ativas nesta fase (conforme `AGENTS.md`), LessonSessionMode, LessonSummary, LessonCompleteScreenProps

### Community 37 - "fs-curriculum-repository.ts"
Cohesion: 0.15
Nodes (23): getLessonPlayerData(), getPlacementPlayerData(), listLessonIds(), listPlacementSectionIds(), loadExercisesById(), loadTrailCatalog(), readJson(), resolveExercises() (+15 more)

### Community 38 - "useBoardPreferences"
Cohesion: 0.29
Nodes (6): 1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`), 2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`), Chess Core & Board (`chess.js` + `react-chessboard`), useBoardPreferences(), Probe(), PreferencesHarness()

### Community 39 - "lesson-player.tsx"
Cohesion: 0.16
Nodes (16): nextConfig, lucide-react, next, continueLesson(), createLessonSession(), getLessonProgress(), getLessonSummary(), requestHint() (+8 more)

### Community 40 - "validate-exercise.ts"
Cohesion: 0.20
Nodes (12): 1. Pré-requisitos & Contexto Atual do Repositório, 2. Invariantes Arquiteturais Inegociáveis, 4. Plano de PRs Graduais Recomendado (5 PRs Pequenas), 5. Gate Obrigatório de Verificação Antes de Cada PR, Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code), loadChessPosition(), orientationToTurn(), validateChoices() (+4 more)

### Community 43 - "league-repository-port.ts"
Cohesion: 0.18
Nodes (8): zod@^4.6.7, zod, IsoWeekKeySchema, LeagueTier, IsoWeekKey, LeagueCohortEntry, LeagueCohortRecord, LeagueRepositoryPort

### Community 44 - "createWebAudioSfxAdapter"
Cohesion: 0.29
Nodes (5): createWebAudioSfxAdapter(), ensureContext(), scheduleTone(), HomePage(), WorkbenchRoot()

### Community 45 - "lesson-session.test.ts"
Cohesion: 0.36
Nodes (8): getCurrentCard(), blunder(), choice(), deepFreeze(), make(), mustCard(), play(), theory()

## Knowledge Gaps
- **2 isolated node(s):** `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 305 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `layout.tsx`, `types.ts`, `fs-curriculum-repository.ts`, `useBoardPreferences`, `contracts/index.ts`, `trail-view.tsx`, `lesson-session.test.ts`, `package.json`, `core/index.ts`, `contracts/index.ts`, `interactive-chessboard.test.tsx`, `board-workbench.test.tsx`, `lesson-player.test.tsx`, `JuicyButton`, `design-system/page.tsx`, `devDependencies`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `InteractiveChessboard()` (e.g. with `Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1)` and `O que já está pronto e testado (Fase 1 — 65/65 testes passando)`) actually correct?**
  _`InteractiveChessboard()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `vitest` be split into smaller, more focused modules?**
  _Cohesion score 0.05142857142857143 - nodes in this community are weakly interconnected._
- **Why does `AudioSfxPort` connect `board-workbench.test.tsx` to `types.ts`, `AGENTS.md — AzureChess`, `core/index.ts`, `curriculum-schema.ts`, `interactive-chessboard.test.tsx`, `board-workbench.tsx`, `interactive-chessboard.tsx`, `lesson-player.test.tsx`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._
- **Should `types.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12701612903225806 - nodes in this community are weakly interconnected._
- **Why does `Arquitetura (Núcleo Hexagonal + Fatias Verticais)` connect `AGENTS.md — AzureChess` to `board-workbench.test.tsx`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
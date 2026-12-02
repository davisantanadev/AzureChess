# Graph Report - AzureChess  (2026-12-02)

## Corpus Check
- 178 files · ~79,653 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 7, .example 1, .webmanifest 1)

## Summary
- 1023 nodes · 2287 edges · 63 communities (56 shown, 7 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 71 edges (avg confidence: 0.91)
- Token cost: 10,200 input · 4,100 output

## Graph Freshness
- Built from commit: `28408528`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AzureChess
- vitest
- drizzle-postgres.pg.ts
- types.ts
- board-preferences-context.tsx
- AGENTS.md
- .subscribe
- ci.yml
- contracts/index.ts
- compilerOptions
- curriculum/trail-progress.ts
- compilerOptions
- postgres
- hearts-engine.ts
- package.json
- drizzle-gamification-repository.ts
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
- TrailProgressPort
- design-system/page.tsx
- streak-engine.ts
- devDependencies
- dependencies
- eslint
- TrailProgressSnapshot
- layout.tsx
- Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code)
- lesson-complete-screen.tsx
- fs-curriculum-repository.ts
- useBoardPreferences
- react
- validate-exercise.ts
- BoardPreferencesContextValue
- core/index.ts
- league-repository-port.ts
- schema.ts
- league-engine.ts
- in-memory-gamification-repository.ts
- Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code)
- local-trail-progress-adapter.ts
- trail-view.tsx
- shop-engine.ts
- AGENTS.md — AzureChess
- DESIGN.md — Sistema Visual "Azure Royal & Tactical"
- app-nav.tsx
- ADR-001: Arquitetura Web PWA Monólito Modular com Núcleo Hexagonal Isolado
- PRODUCT.md — AzureChess ("Duolingo de Xadrez")
- drizzle.config.ts
- 2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`)
- 3. Escopo Completo da Fase 3
- 1. Contexto Atual do Repositório (Pós-Fase 2 — 244/244 Testes Verdes)
- SectionBlockProps
- vite@^8.4.0

## God Nodes (most connected - your core abstractions)
1. `vitest` - 37 edges
2. `InteractiveChessboard()` - 29 edges
3. `TrailProgressSnapshot` - 21 edges
4. `react` - 20 edges
5. `LessonPlayer()` - 20 edges
6. `compilerOptions` - 20 edges
7. `GamificationProfile` - 19 edges
8. `applyChessMove()` - 19 edges
9. `BoardWorkbench()` - 19 edges
10. `AudioSfxPort` - 18 edges

## Surprising Connections (you probably didn't know these)
- `Nunca` --references--> `ClockPort`  [INFERRED]
  AGENTS.md → src/contracts/clock-port.ts
- `Bloco 3 — Better Auth (*Guest-First → Conta*) & APIs Protegidas (PR 3.3)` --references--> `ClockPort`  [INFERRED]
  docs/superpowers/plans/2026-12-02-fase-3-gamificacao-auth-banco-handoff-claude.md → src/contracts/clock-port.ts
- `5. Catálogo Inicial de Regras de Negócio (`RN01`–`RN12`)` --references--> `ClockPort`  [INFERRED]
  PRODUCT.md → src/contracts/clock-port.ts
- `4. Plano de PRs Graduais Recomendado (5 PRs Pequenas)` --references--> `TrailProgressPort`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/contracts/trail-progress-port.ts
- `Pontos de extensão já preparados na Fase 2` --references--> `LessonSummary`  [INFERRED]
  docs/superpowers/plans/2026-12-02-fase-3-gamificacao-auth-banco-handoff-claude.md → src/core/curriculum/lesson-session.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Commercial-Safe MIT/BSD/CC0 & Isolated-UCI Chess Stack** — docs_superpowers_specs_2026_11_30_azurechess_master_design_adr_002_license_audit, docs_superpowers_specs_2026_11_30_azurechess_master_design_react_chessboard_mit, docs_superpowers_specs_2026_11_30_azurechess_master_design_chess_js_bsd, docs_superpowers_specs_2026_11_30_azurechess_master_design_stockfish_19_uci_worker, docs_superpowers_specs_2026_11_30_azurechess_master_design_maia2_mit_bots [EXTRACTED 1.00]
- **Pre-Feature Architecture & Quality Fitness Functions (FF-01 to FF-05)** — docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_01_02_core_boundaries, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_03_curriculum_integrity, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_04_05_bundle_test_guards, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_2_foundation_rails_ci, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_4_curriculum_validator [EXTRACTED 1.00]
- **Stack Client-Side de Tabuleiro Interativo e Motor de Xadrez** — docs_superpowers_specs_2026_11_30_especificacao_original_chessground, docs_superpowers_specs_2026_11_30_especificacao_original_chess_js, docs_superpowers_specs_2026_11_30_especificacao_original_stockfish_js, docs_superpowers_specs_2026_11_30_especificacao_original_motor_licoes_interativas, docs_superpowers_specs_2026_11_30_especificacao_original_tabuleiro_sandbox, docs_superpowers_specs_2026_11_30_especificacao_original_elenco_bots_humanizados [EXTRACTED 1.00]
- **Ciclo de Retenção, Gamificação e Revisão Estilo Duolingo** — docs_superpowers_specs_2026_11_30_especificacao_original_snake_path, docs_superpowers_specs_2026_11_30_especificacao_original_coracoes_energia, docs_superpowers_specs_2026_11_30_especificacao_original_ofensiva_streaks, docs_superpowers_specs_2026_11_30_especificacao_original_ligas_xp, docs_superpowers_specs_2026_11_30_especificacao_original_gemas_loja_missoes, docs_superpowers_specs_2026_11_30_especificacao_original_revisao_inteligente_srs [EXTRACTED 1.00]
- **Phase 1 Interactive Board Vertical Slice (Core, Design System, Audio, Board & Workbench)** — docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_3_chess_core, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_5_juicy_design_system, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_6_web_audio_sfx, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_7_interactive_chessboard, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_8_board_workbench [EXTRACTED 1.00]

## Communities (63 total, 7 thin omitted)

### Community 0 - "AzureChess"
Cohesion: 0.09
Nodes (37): Implementation Plan 1: Increment 0 (Rails + Graphify) & Phase 1 Board, Task 1: Canonical Docs (AGENTS/CLAUDE/PRODUCT/DESIGN), ADRs & Local Skills, Task 2: Next.js 15 PWA Bootstrap, Docker Postgres, Fitness Functions & Graphify Hook, Task 3: Pure FIDE Chess Core (src/core/chess & AudioSfxPort), Task 4: Zod ExerciseSchema & FF-03 Curriculum Integrity Validator, Task 5: Azure Royal CSS Tokens, BoardPreferencesProvider & JuicyButton, Task 6: Zero-Latency Web Audio SFX Adapter (web-audio-sfx-adapter), Task 7: Accessible InteractiveChessboard, SVG Arrow Palette & Promotion Dialog (+29 more)

### Community 1 - "vitest"
Cohesion: 0.05
Nodes (33): @vitejs/plugin-react@^6.3.0, @vitejs/plugin-react, vitest, ExerciseSchema, LocalDateKeySchema, validateTrailCatalog(), collectJsonFiles(), BIN (+25 more)

### Community 2 - "drizzle-postgres.pg.ts"
Cohesion: 0.11
Nodes (22): postgres@^4.2.0, drizzle-orm, postgres, createDb(), CreateDbOptions, Db, DbHandle, isUniqueViolation() (+14 more)

### Community 3 - "types.ts"
Cohesion: 0.13
Nodes (26): O que já está pronto e testado (Fase 1 — 65/65 testes passando), applyChessMove(), applyCoordinateMove(), buildMoveSuccess(), classifyMoveSound(), compareSquares(), extractBoardState(), getLegalMovesFromSquare() (+18 more)

### Community 4 - "board-preferences-context.tsx"
Cohesion: 0.13
Nodes (14): BoardInputMode, BoardInputModeSchema, BoardPreferencesContext, BoardPreferencesState, emitStorageChange(), FALLBACK_PREFERENCES, getDefaultState(), parseStoredPreferences() (+6 more)

### Community 5 - "AGENTS.md"
Cohesion: 0.22
Nodes (5): ADR-002: Política de Licenciamento Comercial (MIT / BSD / CC0-1.0) e Isolamento de Engine GPLv3 via Protocolo UCI, Alternativas Descartadas, Consequências, Contexto, Decisão

### Community 7 - "ci.yml"
Cohesion: 0.06
Nodes (37): concurrency, cancel-in-progress, group, env, name, runs-on, services, steps (+29 more)

### Community 8 - "contracts/index.ts"
Cohesion: 0.10
Nodes (28): ARROW_COLOR_TO_ROLE, ArrowColorSchema, ArrowRoleSchema, Exercise, EXERCISE_TYPES, ExerciseArrowInputSchema, ExerciseInput, ExerciseType (+20 more)

### Community 9 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+14 more)

### Community 10 - "curriculum/trail-progress.ts"
Cohesion: 0.17
Nodes (11): completeLesson(), computeLessonStatuses(), createEmptyTrailProgress(), FlatLesson, flattenLessons(), fakeStorage(), throwing, lesson() (+3 more)

### Community 11 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, baseUrl, esModuleInterop, isolatedModules, lib, module, moduleResolution, noEmit (+11 more)

### Community 12 - "postgres"
Cohesion: 0.11
Nodes (18): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, container_name (+10 more)

### Community 13 - "hearts-engine.ts"
Cohesion: 0.20
Nodes (13): MAX_HEARTS, assertValidNow(), awardPracticeHeart(), computeRegeneratedHearts(), consumeHeart(), ConsumeHeartResult, DEFAULT_HEART_REFILL_COST_GEMS, HEART_REFILL_INTERVAL_MS (+5 more)

### Community 14 - "package.json"
Cohesion: 0.13
Nodes (14): dependency-cruiser@^18.9.0, @tailwindcss/postcss@^4.3.5, @types/node@^24.19.4, @types/react-dom@^19.3.0, engines, node, name, private (+6 more)

### Community 15 - "drizzle-gamification-repository.ts"
Cohesion: 0.21
Nodes (13): DrizzleGamificationRepository, ProfileRow, profileToValues(), readOwnedItems(), readState(), rowToProfile(), byId(), lockUser() (+5 more)

### Community 16 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, build, db:generate, db:migrate, db:studio, dev, format, format:check (+7 more)

### Community 17 - "contracts/index.ts"
Cohesion: 0.11
Nodes (18): BoardThemeIdSchema, DEFAULT_BOARD_THEME, DEFAULT_LEAGUE_TIER, GamificationProfileSchema, LeagueCohortView, LeagueCohortViewSchema, LeagueStandingEntrySchema, LeagueTierSchema (+10 more)

### Community 18 - "Engine UCI Isolada & Game Review Determinístico"
Cohesion: 0.50
Nodes (3): 1. Isolamento GPLv3 & Protocolo UCI (`ADR-002`), 2. Curva Lichess `Win%` & Classificação de Lances (`RN09`–`RN10`), Engine UCI Isolada & Game Review Determinístico

### Community 19 - "interactive-chessboard.test.tsx"
Cohesion: 0.19
Nodes (11): Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1), BoardPreferencesProvider(), readRawPreferences(), ControlledBoard(), dragSquareToSquare(), getDraggableOnSquare(), getSquareCenter(), Harness() (+3 more)

### Community 20 - "board-workbench.tsx"
Cohesion: 0.10
Nodes (21): DEFAULT_START_FEN, ApplyMoveSuccess, BoardArrow, BoardOrientation, PieceColor, SquareHighlight, AudioSfxPort, BoardWorkbench() (+13 more)

### Community 22 - "board-workbench.test.tsx"
Cohesion: 0.13
Nodes (11): createWebAudioSfxAdapter(), ensureContext(), scheduleTone(), SOUND_RECIPES, ToneSpec, HomePage(), WorkbenchRoot(), ChessSoundEvent (+3 more)

### Community 23 - "lesson-session.ts"
Cohesion: 0.10
Nodes (38): continueLesson(), createLessonSession(), evaluateMoveAnswer(), getCurrentCard(), getLessonProgress(), getLessonSummary(), getPresentedPosition(), LessonCard (+30 more)

### Community 24 - "interactive-chessboard.tsx"
Cohesion: 0.11
Nodes (27): Square, BOARD_STYLE, buildArrowPathD(), buildSquareHighlightStyle(), DARK_NOTATION_STYLE, DARK_SQUARE_STYLE, describeSquare(), DROP_SQUARE_STYLE (+19 more)

### Community 25 - "lesson-player.test.tsx"
Cohesion: 0.15
Nodes (11): blunder, choice, choice2, createAudio(), createProgressPort(), guided, playMove, playUci() (+3 more)

### Community 27 - "TrailProgressPort"
Cohesion: 0.13
Nodes (13): 1.1 Contratos em `src/contracts/`, 1.2 Máquina de Estados da Sessão de Lição (`src/core/curriculum/lesson-session.ts`), 1.3 Motor da Trilha Linear & Placement Test (`src/core/curriculum/trail-progress.ts`), 3. Escopo Completo da Fase 2, Bloco 1 — Contratos & Domínio Puro do Motor de Lições e Trilha (PR 2.2), Bloco 2 — Currículo Real das Seções 1 e 2 (`0–800 Elo`) Validado por `FF-03` (PR 2.3), Bloco 3 — Feature `lesson-player` (`src/features/lesson-player/`) (PR 2.4), Bloco 4 — Feature `trail` ("Snake Path") & Navegação Global (PR 2.5) (+5 more)

### Community 28 - "design-system/page.tsx"
Cohesion: 0.18
Nodes (13): ARROW_ROLES, ArrowPreviewSvg(), BUTTON_SIZES, BUTTON_VARIANTS, COLOR_TOKENS, ColorTokenItem, DesignSystemPage(), ELO_SECTIONS (+5 more)

### Community 29 - "streak-engine.ts"
Cohesion: 0.25
Nodes (11): DEFAULT_STREAK_TIMEZONE, applyDailyActivity(), assertValidNow(), DailyActivityResult, diffLocalDays(), EffectiveStreak, getEffectiveStreak(), isValidTimeZone() (+3 more)

### Community 30 - "devDependencies"
Cohesion: 0.11
Nodes (18): devDependencies, @electric-sql/pglite@^0.6.1, jsdom@^31.0.1, prettier@^3.10.1, tailwindcss@^4.3.5, @testing-library/jest-dom@^8.0.0, @testing-library/user-event@^14.6.13, @types/react@^19.3.3 (+10 more)

### Community 31 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, chess.js@^1.4.0, class-variance-authority@^0.7.1, clsx@^2.1.1, drizzle-orm@^0.45.4, react@^19.3.1, react-chessboard@^5.12.4, react-dom@^19.3.1 (+9 more)

### Community 32 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9.39.5, eslint-config-next@^16.4.6, eslint, eslint-config-next

### Community 33 - "TrailProgressSnapshot"
Cohesion: 0.13
Nodes (16): InMemoryRepositories, UserRecord, EconomicMutation, EconomicMutationFailure, EconomicMutationSuccess, EconomicState, GamificationRepositoryPort, TrailProgressRepositoryPort (+8 more)

### Community 34 - "layout.tsx"
Cohesion: 0.18
Nodes (10): fredoka, jetbrainsMono, metadata, nunito, RootLayout(), BOOLEAN_FIELDS, ENUM_FIELDS, getPreferencesBootstrapScript() (+2 more)

### Community 35 - "Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code)"
Cohesion: 0.22
Nodes (7): Arquitetura (Núcleo Hexagonal + Fatias Verticais), 0. Pré-requisito Obrigatório de Git Antes de Iniciar a Fase 3, 2. Invariantes Arquiteturais Inegociáveis, 4. Plano de PRs Graduais Recomendado (Todas contra `main`), 5. Gate Obrigatório de Verificação Antes de Cada PR, Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code), ClockPort

### Community 36 - "lesson-complete-screen.tsx"
Cohesion: 0.47
Nodes (5): lucide-react@^1.85.0, lucide-react, LessonSessionMode, LessonSummary, LessonCompleteScreenProps

### Community 37 - "fs-curriculum-repository.ts"
Cohesion: 0.12
Nodes (27): nextConfig, next@^16.4.6, next, getLessonPlayerData(), getPlacementPlayerData(), listLessonIds(), listPlacementSectionIds(), loadExercisesById() (+19 more)

### Community 38 - "useBoardPreferences"
Cohesion: 0.40
Nodes (5): @testing-library/react@^16.3.3, @testing-library/react, useBoardPreferences(), Probe(), PreferencesHarness()

### Community 39 - "react"
Cohesion: 0.24
Nodes (11): react, DesignSystemToolbar(), isActivationKey(), JuicyButton, JuicyButtonProps, JuicyButtonSize, JuicyButtonVariant, juicyButtonVariants (+3 more)

### Community 40 - "validate-exercise.ts"
Cohesion: 0.36
Nodes (8): loadChessPosition(), ExerciseIntegrityResult, orientationToTurn(), validateChoices(), validateExerciseIntegrity(), validateOrientationAndPreMove(), validateSolutions(), handleLoadFenSubmit()

### Community 42 - "core/index.ts"
Cohesion: 0.26
Nodes (12): computeLessonReward(), LESSON_BASE_XP, LESSON_FIRST_COMPLETION_GEMS, LESSON_GOOD_ACCURACY_BONUS_XP, LESSON_GOOD_ACCURACY_THRESHOLD, LESSON_PERFECT_BONUS_XP, LESSON_PRACTICE_XP, LessonReward (+4 more)

### Community 43 - "league-repository-port.ts"
Cohesion: 0.23
Nodes (8): DrizzleLeagueRepository, toRecord(), IsoWeekKeySchema, LeagueTier, IsoWeekKey, LeagueCohortEntry, LeagueCohortRecord, LeagueRepositoryPort

### Community 44 - "schema.ts"
Cohesion: 0.23
Nodes (10): gamificationEvents, inList(), leagueCohorts, leagueMemberships, leagueXpEvents, userGamificationProfiles, userInventoryItems, userSkippedUnits (+2 more)

### Community 45 - "league-engine.ts"
Cohesion: 0.18
Nodes (15): COHORT_MAX_SIZE, LEAGUE_TIERS, LeagueStandingEntry, LeagueZone, assertValidInstant(), CohortMemberInput, DEMOTION_SLOTS, getIsoWeekBounds() (+7 more)

### Community 46 - "in-memory-gamification-repository.ts"
Cohesion: 0.31
Nodes (9): createInMemoryRepositories(), readTrail(), stateOf(), emptyTrail(), KeyedMutex, LedgerEntry, mergeTrail(), uniq() (+1 more)

### Community 47 - "Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code)"
Cohesion: 0.33
Nodes (5): 1. Pré-requisitos & Contexto Atual do Repositório, 2. Invariantes Arquiteturais Inegociáveis, 4. Plano de PRs Graduais Recomendado (5 PRs Pequenas), 5. Gate Obrigatório de Verificação Antes de Cada PR, Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code)

### Community 49 - "local-trail-progress-adapter.ts"
Cohesion: 0.21
Nodes (8): cloneSnapshot(), createLocalTrailProgressAdapter(), LocalTrailProgressAdapterOptions, resolveDefaultStorage(), StorageLike, TRAIL_PROGRESS_STORAGE_KEY, getTrailProgressPort(), resetTrailProgressPortForTests()

### Community 50 - "trail-view.tsx"
Cohesion: 0.12
Nodes (14): SectionDefinition, TrailViewProps, createProgressStore(), EMPTY_SNAPSHOT, FlatNode, isDone(), nodeColors(), SectionBlock() (+6 more)

### Community 51 - "shop-engine.ts"
Cohesion: 0.19
Nodes (12): BOARD_THEME_IDS, BoardThemeId, ShopItem, refillHeartsByGems(), CATALOG_ITEMS, equipBoardTheme(), EquipResult, fail() (+4 more)

### Community 52 - "AGENTS.md — AzureChess"
Cohesion: 0.29
Nodes (7): AGENTS.md — AzureChess, Comandos, graphify, Nunca, Referências Externas, Skills por Fase, This is NOT the Next.js you know

### Community 53 - "DESIGN.md — Sistema Visual "Azure Royal & Tactical""
Cohesion: 0.25
Nodes (8): 1. Tokens Semânticos (Light Mode & Dark Mode), 2. Tipografia Tripla, 3. Física do Botão 3D Tátil (`JuicyButton` / `.btn-juicy`), 4. Orçamento de Viewport (`100dvh`) e Movimento de Peças, 5. Tabela de Daltonismo e Dupla Codificação de Setas, DESIGN.md — Sistema Visual "Azure Royal & Tactical", Tokens das 6 Seções (trilha), Tokens do Tabuleiro ("Azure Slate")

### Community 54 - "app-nav.tsx"
Cohesion: 0.47
Nodes (4): AppNav(), isActive(), NAV_ITEMS, pathnameMock

### Community 55 - "ADR-001: Arquitetura Web PWA Monólito Modular com Núcleo Hexagonal Isolado"
Cohesion: 0.29
Nodes (6): ADR-001: Arquitetura Web PWA Monólito Modular com Núcleo Hexagonal Isolado, Alternativas Descartadas, Consequências, Contexto, Decisão, Governança Automatizada (*Fitness Functions*)

### Community 56 - "PRODUCT.md — AzureChess ("Duolingo de Xadrez")"
Cohesion: 0.29
Nodes (7): 1. Visão do Produto, 2. Elenco de Tutores e Bots ("A Guilda de Lápis-Lazúli"), 3. Roadmap Incremental em 5 Fases, 4. Currículo Pedagógico (6 Seções: 0 a 2000+ Elo), 5. Catálogo Inicial de Regras de Negócio (`RN01`–`RN12`), 6. Restrições Regulatórias e Fora de Escopo, PRODUCT.md — AzureChess ("Duolingo de Xadrez")

### Community 57 - "drizzle.config.ts"
Cohesion: 0.40
Nodes (4): command, OFFLINE_COMMANDS, drizzle-kit@^0.31.11, drizzle-kit

### Community 58 - "2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`)"
Cohesion: 0.50
Nodes (3): 1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`), 2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`), Chess Core & Board (`chess.js` + `react-chessboard`)

### Community 59 - "3. Escopo Completo da Fase 3"
Cohesion: 0.33
Nodes (6): 3. Escopo Completo da Fase 3, Bloco 1 — Domínio Puro de Gamificação (`src/contracts/` + `src/core/gamification/`) (PR 3.1), Bloco 2 — PostgreSQL 16 + Drizzle ORM & Repositórios Transacionais (PR 3.2), Bloco 3 — Better Auth (*Guest-First → Conta*) & APIs Protegidas (PR 3.3), Bloco 4 — TanStack Query, HUD & Integração no `LessonPlayer` e Trilha (PR 3.4), Bloco 5 — Páginas `/loja`, `/ligas`, `/conta` & Temas Cosméticos no Tabuleiro (PR 3.5)

### Community 60 - "1. Contexto Atual do Repositório (Pós-Fase 2 — 244/244 Testes Verdes)"
Cohesion: 0.67
Nodes (3): 1. Contexto Atual do Repositório (Pós-Fase 2 — 244/244 Testes Verdes), Pontos de extensão já preparados na Fase 2, Skills ativas nesta fase (conforme `AGENTS.md`)

## Knowledge Gaps
- **2 isolated node(s):** `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 329 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `drizzle-postgres.pg.ts`, `types.ts`, `curriculum/trail-progress.ts`, `hearts-engine.ts`, `package.json`, `contracts/index.ts`, `interactive-chessboard.test.tsx`, `board-workbench.tsx`, `board-workbench.test.tsx`, `lesson-session.ts`, `lesson-player.test.tsx`, `streak-engine.ts`, `devDependencies`, `TrailProgressSnapshot`, `layout.tsx`, `fs-curriculum-repository.ts`, `useBoardPreferences`, `react`, `core/index.ts`, `league-engine.ts`, `local-trail-progress-adapter.ts`, `trail-view.tsx`, `app-nav.tsx`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `InteractiveChessboard()` (e.g. with `Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1)` and `O que já está pronto e testado (Fase 1 — 65/65 testes passando)`) actually correct?**
  _`InteractiveChessboard()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AzureChess` be split into smaller, more focused modules?**
  _Cohesion score 0.08880666049953746 - nodes in this community are weakly interconnected._
- **Why does `ClockPort` connect `Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code)` to `contracts/index.ts`, `Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code)`, `AGENTS.md — AzureChess`, `ADR-001: Arquitetura Web PWA Monólito Modular com Núcleo Hexagonal Isolado`, `PRODUCT.md — AzureChess ("Duolingo de Xadrez")`, `3. Escopo Completo da Fase 3`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Should `vitest` be split into smaller, more focused modules?**
  _Cohesion score 0.05279034690799397 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `layout.tsx`, `lesson-complete-screen.tsx`, `fs-curriculum-repository.ts`, `board-preferences-context.tsx`, `package.json`, `local-trail-progress-adapter.ts`, `trail-view.tsx`, `interactive-chessboard.test.tsx`, `board-workbench.tsx`, `board-workbench.test.tsx`, `lesson-session.ts`, `interactive-chessboard.tsx`, `app-nav.tsx`, `lesson-player.test.tsx`, `dependencies`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
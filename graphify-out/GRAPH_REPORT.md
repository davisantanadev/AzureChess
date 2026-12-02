# Graph Report - AzureChess  (2026-12-02)

## Corpus Check
- 257 files · ~118,519 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 7, .example 1, .webmanifest 1)

## Summary
- 1525 nodes · 3722 edges · 90 communities (83 shown, 7 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 114 edges (avg confidence: 0.89)
- Token cost: 10,200 input · 4,100 output

## Graph Freshness
- Built from commit: `720fdd2d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AzureChess
- complete-lesson.ts
- vitest
- chess/types.ts
- createWebAudioSfxAdapter
- ADR-002: Política de Licenciamento Comercial (MIT / BSD / CC0-1.0) e Isolamento de Engine GPLv3 via Protocolo UCI
- Plano & Handoff Executivo — Fase 4 do AzureChess (para Claude Code)
- ci.yml
- contracts/index.ts
- compilerOptions
- board-preferences-context.tsx
- compilerOptions
- postgres
- core/index.ts
- package.json
- auth-flow.test.ts
- scripts
- memoryHarness
- Engine UCI Isolada & Game Review Determinístico
- progress-route.test.ts
- board-workbench.tsx
- CLAUDE.md
- fs-curriculum-repository.ts
- design-system/page.tsx
- interactive-chessboard.tsx
- auth.ts
- postcss.config.mjs
- guest-session-bootstrap.tsx
- TrailProgressPort
- api-http.ts
- devDependencies
- dependencies
- eslint
- drizzle-gamification-repository.ts
- lesson-player-root.tsx
- 3. Escopo Completo da Fase 3
- schema.ts
- fs-curriculum-repository.ts
- lesson-player.test.tsx
- Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code)
- lesson-gamification.ts
- create-auth.ts
- league-engine.ts
- profile/route.ts
- hearts-engine.ts
- trail-view.tsx
- use-cases/index.ts
- react
- purchase/route.ts
- gamification-schema.ts
- completeLesson
- streak-engine.ts
- drizzle-league-repository.ts
- interactive-chessboard.test.tsx
- lesson-player.tsx
- next
- api-security.test.ts
- drizzle.config.ts
- in-memory-gamification-repository.ts
- createLocalTrailProgressAdapter
- lesson-complete-screen.tsx
- gamification-http-client.ts
- createGamificationHttpClient
- @testing-library/jest-dom
- api-handlers.ts
- query-provider-and-hud.test.tsx
- repository-contract.ts
- container.ts
- preset-positions.ts
- LessonPlayer
- migrate-guest/route.ts
- lesson-session.test.ts
- guest-to-account.e2e.test.ts
- GamificationRepositoryPort
- JuicyButton
- auth-schema.test.ts
- api-deps.ts
- @vitejs/plugin-react
- ClockPort
- curriculum/trail-progress.ts
- DESIGN.md — Sistema Visual "Azure Royal & Tactical"
- TrailProgressSnapshot
- ADR-001: Arquitetura Web PWA Monólito Modular com Núcleo Hexagonal Isolado
- PRODUCT.md — AzureChess ("Duolingo de Xadrez")
- ff01-infra-imports.arch.test.ts
- Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code)
- current/route.ts
- mistake/route.ts
- LessonGamificationPort

## God Nodes (most connected - your core abstractions)
1. `vitest` - 64 edges
2. `completeLesson()` - 34 edges
3. `InteractiveChessboard()` - 29 edges
4. `react` - 28 edges
5. `LessonPlayer()` - 27 edges
6. `TrailProgressSnapshot` - 26 edges
7. `GamificationProfile` - 23 edges
8. `GamificationUseCaseDeps` - 22 edges
9. `@testing-library/react` - 21 edges
10. `ShopItemId` - 20 edges

## Surprising Connections (you probably didn't know these)
- `Bloco 1 — Contratos (`EnginePort`, `BotPort`) & Domínio Puro de Game Review + `RN02` (PR 4.1)` --references--> `AlternativeMoveValidatorPort`  [INFERRED]
  docs/superpowers/plans/2026-12-02-fase-4-engine-bots-game-review-handoff-claude.md → src/contracts/alternative-move-validator-port.ts
- `2. Invariantes Arquiteturais Inegociáveis` --references--> `ClockPort`  [INFERRED]
  docs/superpowers/plans/2026-12-02-fase-3-gamificacao-auth-banco-handoff-claude.md → src/contracts/clock-port.ts
- `4. Plano de PRs Graduais Recomendado (Todas contra `main`)` --references--> `ClockPort`  [INFERRED]
  docs/superpowers/plans/2026-12-02-fase-3-gamificacao-auth-banco-handoff-claude.md → src/contracts/clock-port.ts
- `5. Catálogo Inicial de Regras de Negócio (`RN01`–`RN12`)` --references--> `ClockPort`  [INFERRED]
  PRODUCT.md → src/contracts/clock-port.ts
- `4. Plano de PRs Graduais Recomendado (5 PRs Pequenas)` --references--> `TrailProgressPort`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/contracts/trail-progress-port.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Commercial-Safe MIT/BSD/CC0 & Isolated-UCI Chess Stack** — docs_superpowers_specs_2026_11_30_azurechess_master_design_adr_002_license_audit, docs_superpowers_specs_2026_11_30_azurechess_master_design_react_chessboard_mit, docs_superpowers_specs_2026_11_30_azurechess_master_design_chess_js_bsd, docs_superpowers_specs_2026_11_30_azurechess_master_design_stockfish_19_uci_worker, docs_superpowers_specs_2026_11_30_azurechess_master_design_maia2_mit_bots [EXTRACTED 1.00]
- **Pre-Feature Architecture & Quality Fitness Functions (FF-01 to FF-05)** — docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_01_02_core_boundaries, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_03_curriculum_integrity, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_04_05_bundle_test_guards, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_2_foundation_rails_ci, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_4_curriculum_validator [EXTRACTED 1.00]
- **Stack Client-Side de Tabuleiro Interativo e Motor de Xadrez** — docs_superpowers_specs_2026_11_30_especificacao_original_chessground, docs_superpowers_specs_2026_11_30_especificacao_original_chess_js, docs_superpowers_specs_2026_11_30_especificacao_original_stockfish_js, docs_superpowers_specs_2026_11_30_especificacao_original_motor_licoes_interativas, docs_superpowers_specs_2026_11_30_especificacao_original_tabuleiro_sandbox, docs_superpowers_specs_2026_11_30_especificacao_original_elenco_bots_humanizados [EXTRACTED 1.00]
- **Ciclo de Retenção, Gamificação e Revisão Estilo Duolingo** — docs_superpowers_specs_2026_11_30_especificacao_original_snake_path, docs_superpowers_specs_2026_11_30_especificacao_original_coracoes_energia, docs_superpowers_specs_2026_11_30_especificacao_original_ofensiva_streaks, docs_superpowers_specs_2026_11_30_especificacao_original_ligas_xp, docs_superpowers_specs_2026_11_30_especificacao_original_gemas_loja_missoes, docs_superpowers_specs_2026_11_30_especificacao_original_revisao_inteligente_srs [EXTRACTED 1.00]
- **Phase 1 Interactive Board Vertical Slice (Core, Design System, Audio, Board & Workbench)** — docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_3_chess_core, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_5_juicy_design_system, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_6_web_audio_sfx, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_7_interactive_chessboard, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_8_board_workbench [EXTRACTED 1.00]

## Communities (90 total, 7 thin omitted)

### Community 0 - "AzureChess"
Cohesion: 0.09
Nodes (37): Implementation Plan 1: Increment 0 (Rails + Graphify) & Phase 1 Board, Task 1: Canonical Docs (AGENTS/CLAUDE/PRODUCT/DESIGN), ADRs & Local Skills, Task 2: Next.js 15 PWA Bootstrap, Docker Postgres, Fitness Functions & Graphify Hook, Task 3: Pure FIDE Chess Core (src/core/chess & AudioSfxPort), Task 4: Zod ExerciseSchema & FF-03 Curriculum Integrity Validator, Task 5: Azure Royal CSS Tokens, BoardPreferencesProvider & JuicyButton, Task 6: Zero-Latency Web Audio SFX Adapter (web-audio-sfx-adapter), Task 7: Accessible InteractiveChessboard, SVG Arrow Palette & Promotion Dialog (+29 more)

### Community 1 - "complete-lesson.ts"
Cohesion: 0.24
Nodes (9): LessonCompletionReward, claimOnce(), claimPractice(), locate(), Located, LOCKED_ERROR, PRACTICE_DAILY_SLOTS, PRACTICE_DAILY_XP_CAP (+1 more)

### Community 2 - "vitest"
Cohesion: 0.14
Nodes (22): drizzle-orm, vitest, CreateDbOptions, Db, DbHandle, isUniqueViolation(), createDrizzleRepositories(), schema (+14 more)

### Community 3 - "chess/types.ts"
Cohesion: 0.11
Nodes (32): O que já está pronto e testado (Fase 1 — 65/65 testes passando), applyChessMove(), applyCoordinateMove(), buildMoveSuccess(), classifyMoveSound(), compareSquares(), extractBoardState(), getLegalMovesFromSquare() (+24 more)

### Community 4 - "createWebAudioSfxAdapter"
Cohesion: 0.11
Nodes (14): 1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`), 2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`), Chess Core & Board (`chess.js` + `react-chessboard`), createWebAudioSfxAdapter(), ensureContext(), scheduleTone(), SOUND_RECIPES, ToneSpec (+6 more)

### Community 5 - "ADR-002: Política de Licenciamento Comercial (MIT / BSD / CC0-1.0) e Isolamento de Engine GPLv3 via Protocolo UCI"
Cohesion: 0.20
Nodes (6): ADR-002: Política de Licenciamento Comercial (MIT / BSD / CC0-1.0) e Isolamento de Engine GPLv3 via Protocolo UCI, Alternativas Descartadas, Consequências, Contexto, Decisão, Emenda 1 (2026-12-02): Apache-2.0 e Unlicense na Stack Permissiva

### Community 6 - "Plano & Handoff Executivo — Fase 4 do AzureChess (para Claude Code)"
Cohesion: 0.14
Nodes (13): 0. Pré-requisito Obrigatório de Git & Conclusão da Fase 3, 1. Contexto & Skills Ativas da Fase 4, 2. Invariantes Arquiteturais e de Licenciamento Inegociáveis, 3. Escopo Completo da Fase 4, 4. Plano de PRs Graduais Recomendado (Todas contra `main`), 5. Gate Obrigatório de Verificação Antes de Cada PR, Bloco 1 — Contratos (`EnginePort`, `BotPort`) & Domínio Puro de Game Review + `RN02` (PR 4.1), Bloco 2 — Adapter Stockfish 19 Lite UCI Isolado & Integração `RN02` (PR 4.2) (+5 more)

### Community 7 - "ci.yml"
Cohesion: 0.06
Nodes (37): concurrency, cancel-in-progress, group, env, name, runs-on, services, steps (+29 more)

### Community 8 - "contracts/index.ts"
Cohesion: 0.09
Nodes (31): ARROW_COLOR_TO_ROLE, ArrowColorSchema, ArrowRoleSchema, Exercise, EXERCISE_TYPES, ExerciseArrowInputSchema, ExerciseInput, ExerciseType (+23 more)

### Community 9 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+14 more)

### Community 10 - "board-preferences-context.tsx"
Cohesion: 0.07
Nodes (21): RootLayout(), BoardInputMode, BoardInputModeSchema, BoardPreferencesContext, BoardPreferencesContextValue, BoardPreferencesState, emitStorageChange(), FALLBACK_PREFERENCES (+13 more)

### Community 11 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, baseUrl, esModuleInterop, isolatedModules, lib, module, moduleResolution, noEmit (+11 more)

### Community 12 - "postgres"
Cohesion: 0.11
Nodes (18): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, container_name (+10 more)

### Community 13 - "core/index.ts"
Cohesion: 0.11
Nodes (31): evaluateMoveAnswer(), getPresentedPosition(), LessonCard, LessonCardStatus, LessonFeedbackSound, LessonProgress, LessonRetry, LessonSessionOptions (+23 more)

### Community 14 - "package.json"
Cohesion: 0.13
Nodes (14): jsdom@^31.0.1, prettier@^3.10.1, @types/react-dom@^19.3.0, vite@^8.4.0, engines, node, name, private (+6 more)

### Community 15 - "auth-flow.test.ts"
Cohesion: 0.15
Nodes (16): AzureAuth, OnGuestLinked, authWith(), call(), CallOptions, cookieHeader(), failedSignIns(), Harness (+8 more)

### Community 16 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, build, db:generate, db:migrate, db:studio, dev, format, format:check (+7 more)

### Community 18 - "Engine UCI Isolada & Game Review Determinístico"
Cohesion: 0.50
Nodes (3): 1. Isolamento GPLv3 & Protocolo UCI (`ADR-002`), 2. Curva Lichess `Win%` & Classificação de Lances (`RN09`–`RN10`), Engine UCI Isolada & Game Review Determinístico

### Community 19 - "progress-route.test.ts"
Cohesion: 0.27
Nodes (6): ApiDeps, createReadHandler(), sanitizedLog(), createProgressHandler(), RateLimiter, setup()

### Community 20 - "board-workbench.tsx"
Cohesion: 0.12
Nodes (12): PieceColor, AudioSfxPort, BoardWorkbench(), handleLoadFenSubmit(), BoardWorkbenchProps, buildMovePairRows(), extractMoveNumberFromBeforeFen(), formatStatusBadge() (+4 more)

### Community 22 - "fs-curriculum-repository.ts"
Cohesion: 0.18
Nodes (20): getLessonPlayerData(), getPlacementPlayerData(), listLessonIds(), listPlacementSectionIds(), loadExercisesById(), loadTrailCatalog(), readJson(), resolveExercises() (+12 more)

### Community 23 - "design-system/page.tsx"
Cohesion: 0.15
Nodes (16): lucide-react@^1.85.0, lucide-react, DesignSystemToolbar(), ARROW_ROLES, ArrowPreviewSvg(), BUTTON_SIZES, BUTTON_VARIANTS, COLOR_TOKENS (+8 more)

### Community 24 - "interactive-chessboard.tsx"
Cohesion: 0.11
Nodes (27): Square, BOARD_STYLE, buildArrowPathD(), buildSquareHighlightStyle(), DARK_NOTATION_STYLE, DARK_SQUARE_STYLE, describeSquare(), DROP_SQUARE_STYLE (+19 more)

### Community 25 - "auth.ts"
Cohesion: 0.13
Nodes (15): ClientIpOptions, GET, handle(), POST, AuthConfigError, AuthEnv, csv(), getAuth() (+7 more)

### Community 27 - "guest-session-bootstrap.tsx"
Cohesion: 0.11
Nodes (23): AppAuthClient, authClient, AprenderLayout(), gamificationApi, AuthErrorLike, ensureGuestSession(), EnsureGuestSessionOptions, EnsureGuestSessionResult (+15 more)

### Community 28 - "TrailProgressPort"
Cohesion: 0.11
Nodes (18): 1.1 Contratos em `src/contracts/`, 1.3 Motor da Trilha Linear & Placement Test (`src/core/curriculum/trail-progress.ts`), 3. Escopo Completo da Fase 2, Bloco 1 — Contratos & Domínio Puro do Motor de Lições e Trilha (PR 2.2), Bloco 2 — Currículo Real das Seções 1 e 2 (`0–800 Elo`) Validado por `FF-03` (PR 2.3), Bloco 3 — Feature `lesson-player` (`src/features/lesson-player/`) (PR 2.4), Bloco 4 — Feature `trail` ("Snake Path") & Navegação Global (PR 2.5), isEmpty() (+10 more)

### Community 29 - "api-http.ts"
Cohesion: 0.14
Nodes (23): allowedOrigin(), BodyRead, canonicalJson(), createMutationHandler(), defaultLimiters, errorResponse(), formatZodIssues(), IDEMPOTENCY_KEY_REGEX (+15 more)

### Community 30 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, dependency-cruiser@^18.9.0, @electric-sql/pglite@^0.6.1, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @testing-library/react@^16.3.3, @testing-library/user-event@^14.6.13, @types/node@^24.19.4 (+11 more)

### Community 31 - "dependencies"
Cohesion: 0.10
Nodes (21): dependencies, chess.js@^1.4.0, class-variance-authority@^0.7.1, clsx@^2.1.1, drizzle-orm@^0.45.4, next@^16.4.6, postgres@^4.2.0, react@^19.3.1 (+13 more)

### Community 32 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9.39.5, eslint-config-next@^16.4.6, eslint, eslint-config-next

### Community 33 - "drizzle-gamification-repository.ts"
Cohesion: 0.16
Nodes (17): DrizzleGamificationRepository, ProfileRow, profileToValues(), readOwnedItems(), readState(), rowToProfile(), byId(), DrizzleTrailProgressRepository (+9 more)

### Community 34 - "lesson-player-root.tsx"
Cohesion: 0.27
Nodes (10): @testing-library/react, getPracticeHref(), LessonPlayerRoot(), subscribeNever(), useIsLessonCompleted(), getTrailProgressPort(), resetTrailProgressPortForTests(), captured (+2 more)

### Community 35 - "3. Escopo Completo da Fase 3"
Cohesion: 0.29
Nodes (7): 3. Escopo Completo da Fase 3, Bloco 1 — Domínio Puro de Gamificação (`src/contracts/` + `src/core/gamification/`) (PR 3.1), Bloco 2 — PostgreSQL 16 + Drizzle ORM & Repositórios Transacionais (PR 3.2), Bloco 3 — Better Auth (*Guest-First → Conta*) & APIs Protegidas (PR 3.3), Bloco 4 — TanStack Query, HUD & Integração no `LessonPlayer` e Trilha (PR 3.4), Bloco 5 — Páginas `/loja`, `/ligas`, `/conta` & Temas Cosméticos no Tabuleiro (PR 3.5), anonymous()

### Community 36 - "schema.ts"
Cohesion: 0.21
Nodes (9): accounts, gamificationEvents, inList(), leagueCohorts, sessions, userGamificationProfiles, userInventoryItems, verifications (+1 more)

### Community 37 - "fs-curriculum-repository.ts"
Cohesion: 0.08
Nodes (24): validateTrailCatalog(), createLessonSession(), BIN, CONFIG, PROIBIDOS, REPO, Violation, checkCatalog() (+16 more)

### Community 38 - "lesson-player.test.tsx"
Cohesion: 0.15
Nodes (11): blunder, choice, choice2, createAudio(), createProgressPort(), guided, playMove, playUci() (+3 more)

### Community 39 - "Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code)"
Cohesion: 0.33
Nodes (5): 1. Pré-requisitos & Contexto Atual do Repositório, 2. Invariantes Arquiteturais Inegociáveis, 4. Plano de PRs Graduais Recomendado (5 PRs Pequenas), 5. Gate Obrigatório de Verificação Antes de Cada PR, Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code)

### Community 40 - "lesson-gamification.ts"
Cohesion: 0.14
Nodes (17): @tanstack/react-query, GamificationHttpClient, Api, createLessonGamificationPort(), invalidate(), readProfile(), settle(), FailedProfile (+9 more)

### Community 41 - "create-auth.ts"
Cohesion: 0.17
Nodes (21): ANONYMOUS_SIGN_IN_RATE_LIMIT, assertDisplayName(), createAuth(), CreateAuthOptions, GUEST_NAME, GuestLinkedInput, GuestLinkKind, guestLinkKindFromPath() (+13 more)

### Community 42 - "league-engine.ts"
Cohesion: 0.16
Nodes (21): COHORT_MAX_SIZE, IsoWeekKeySchema, LeagueStandingEntry, assertValidInstant(), CohortMemberInput, DEMOTION_SLOTS, getIsoWeekBounds(), getIsoWeekKey() (+13 more)

### Community 43 - "profile/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, GET(), handler, runtime, createProfileHandler()

### Community 44 - "hearts-engine.ts"
Cohesion: 0.23
Nodes (12): assertValidNow(), awardPracticeHeart(), computeRegeneratedHearts(), consumeHeart(), ConsumeHeartResult, HEART_REFILL_INTERVAL_MS, HeartsState, PracticeHeartResult (+4 more)

### Community 45 - "trail-view.tsx"
Cohesion: 0.09
Nodes (17): SectionDefinition, TrailViewProps, createProgressStore(), onVisibility(), refresh(), EMPTY_SNAPSHOT, FlatNode, isDone() (+9 more)

### Community 46 - "use-cases/index.ts"
Cohesion: 0.17
Nodes (25): BoardThemeId, MAX_STREAK_FREEZES, ShopItemId, CompleteLessonInput, HeartsStatus, recordMistake(), EMPTY_OUTCOME, importLocalTrailSnapshot() (+17 more)

### Community 47 - "react"
Cohesion: 0.13
Nodes (16): react, ConnectedHud(), GamificationHudSlot(), SlotProps, MAX_BOOTSTRAP_ATTEMPTS, formatRefillWait(), GamificationHud(), GamificationHudComponentProps (+8 more)

### Community 48 - "purchase/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, handler, POST(), runtime, createPurchaseHandler()

### Community 49 - "gamification-schema.ts"
Cohesion: 0.12
Nodes (22): BOARD_THEME_IDS, DEFAULT_BOARD_THEME, DEFAULT_LEAGUE_TIER, GamificationProfileSchema, LEAGUE_TIERS, LeagueCohortView, LeagueStandingEntrySchema, LeagueZone (+14 more)

### Community 50 - "completeLesson"
Cohesion: 0.21
Nodes (16): completeLesson(), createDefaultProfile(), ALL_LESSONS, completeAll(), play(), rich(), play(), seedGuest() (+8 more)

### Community 51 - "streak-engine.ts"
Cohesion: 0.25
Nodes (11): DEFAULT_STREAK_TIMEZONE, applyDailyActivity(), assertValidNow(), DailyActivityResult, diffLocalDays(), EffectiveStreak, getEffectiveStreak(), isValidTimeZone() (+3 more)

### Community 52 - "drizzle-league-repository.ts"
Cohesion: 0.19
Nodes (13): DrizzleLeagueRepository, GUEST_DISPLAY_NAME, toDisplayName(), toRecord(), leagueMemberships, leagueXpEvents, users, LeagueTier (+5 more)

### Community 53 - "interactive-chessboard.test.tsx"
Cohesion: 0.15
Nodes (15): Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1), ApplyMoveSuccess, BoardPreferencesProvider(), readRawPreferences(), useBoardPreferences(), Probe(), ControlledBoard(), dragSquareToSquare() (+7 more)

### Community 54 - "lesson-player.tsx"
Cohesion: 0.16
Nodes (15): AnswerPosition, LessonPlayerComponentProps, LessonGamificationResult, LessonHeartsState, LessonPlayerPorts, LessonPlayerProps, answer(), choiceExercise() (+7 more)

### Community 55 - "next"
Cohesion: 0.18
Nodes (11): nextConfig, next, TrailRoot(), AprenderPage(), metadata, ContaPage(), metadata, AppNav() (+3 more)

### Community 56 - "api-security.test.ts"
Cohesion: 0.14
Nodes (10): dynamic, handler, POST(), runtime, createCompleteLessonHandler(), ApiHandler, lessonBody, setup() (+2 more)

### Community 57 - "drizzle.config.ts"
Cohesion: 0.40
Nodes (4): command, OFFLINE_COMMANDS, drizzle-kit@^0.31.11, drizzle-kit

### Community 58 - "in-memory-gamification-repository.ts"
Cohesion: 0.24
Nodes (11): createInMemoryRepositories(), readTrail(), stateOf(), emptyTrail(), IN_MEMORY_DISPLAY_NAME, KeyedMutex, LedgerEntry, mergeTrail() (+3 more)

### Community 59 - "createLocalTrailProgressAdapter"
Cohesion: 0.14
Nodes (10): cloneSnapshot(), createLocalTrailProgressAdapter(), LocalTrailProgressAdapterOptions, resolveDefaultStorage(), StorageLike, TRAIL_PROGRESS_STORAGE_KEY, createEmptyTrailProgress(), fakeStorage() (+2 more)

### Community 60 - "lesson-complete-screen.tsx"
Cohesion: 0.17
Nodes (16): 1.2 Máquina de Estados da Sessão de Lição (`src/core/curriculum/lesson-session.ts`), 1. Contexto Atual do Repositório (Pós-Fase 2 — 244/244 Testes Verdes), Pontos de extensão já preparados na Fase 2, Skills ativas nesta fase (conforme `AGENTS.md`), LessonSessionMode, LessonSummary, requestHint(), dayLabel() (+8 more)

### Community 61 - "gamification-http-client.ts"
Cohesion: 0.12
Nodes (15): CallInit, ErrorBodySchema, GamificationHttpClientOptions, GamificationHttpResult, HeartsResponse, HeartsResponseSchema, nonNegInt, ProfileResponse (+7 more)

### Community 62 - "createGamificationHttpClient"
Cohesion: 0.20
Nodes (6): createGamificationHttpClient(), call(), query(), hearts, reward, setup()

### Community 64 - "api-handlers.ts"
Cohesion: 0.15
Nodes (12): dynamic, GET(), handler, runtime, completeLessonBody, createShopHandler(), equipBody, keyOnly (+4 more)

### Community 65 - "query-provider-and-hud.test.tsx"
Cohesion: 0.18
Nodes (10): GamificationHttpError, fredoka, jetbrainsMono, metadata, nunito, createAppQueryClient(), QueryProvider(), shouldRetryQuery() (+2 more)

### Community 66 - "repository-contract.ts"
Cohesion: 0.33
Nodes (4): defaultsProfile(), emptyTrail(), gainEvent(), runRepositoryContract()

### Community 67 - "container.ts"
Cohesion: 0.21
Nodes (10): systemClock, createDb(), AppServices, getAppServices(), getMemoryRepositories(), MEMORY_KEY, MemoryRepos, onGuestLinked() (+2 more)

### Community 68 - "preset-positions.ts"
Cohesion: 0.18
Nodes (11): ExerciseSchema, DEFAULT_START_FEN, BoardArrow, BoardOrientation, SquareHighlight, INITIAL_PRESET_POSITION, mateF7Exercise, PresetPosition (+3 more)

### Community 69 - "LessonPlayer"
Cohesion: 0.14
Nodes (10): getLessonProgress(), ChoiceList(), defaultIdempotencyKey(), ExitDialog(), LessonPlayer(), handleRefill(), reportCompletion(), retryRewards() (+2 more)

### Community 70 - "migrate-guest/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, handler, POST(), runtime, createMigrateGuestHandler()

### Community 71 - "lesson-session.test.ts"
Cohesion: 0.22
Nodes (13): continueLesson(), getCurrentCard(), getLessonSummary(), applyPlacementTestResult(), completeLesson(), handleContinue(), blunder(), choice() (+5 more)

### Community 72 - "guest-to-account.e2e.test.ts"
Cohesion: 0.21
Nodes (9): completeLesson(), cookieOf(), firstLessons(), holder, request(), Routes, signInAnonymous(), signUp() (+1 more)

### Community 73 - "GamificationRepositoryPort"
Cohesion: 0.20
Nodes (5): InMemoryRepositories, GamificationRepositoryPort, TrailProgressRepositoryPort, LeagueRepositoryPort, RepositoryContractSubject

### Community 74 - "JuicyButton"
Cohesion: 0.27
Nodes (9): isActivationKey(), JuicyButton, JuicyButtonProps, JuicyButtonSize, JuicyButtonVariant, juicyButtonVariants, cn(), SIZES (+1 more)

### Community 75 - "auth-schema.test.ts"
Cohesion: 0.29
Nodes (4): better-auth@^1.7.29, better-auth, MIN_PASSWORD_LENGTH, options

### Community 76 - "api-deps.ts"
Cohesion: 0.17
Nodes (12): readSessionUser(), dynamic, GET(), handler, runtime, dynamic, handler, POST() (+4 more)

### Community 78 - "ClockPort"
Cohesion: 0.22
Nodes (9): AGENTS.md — AzureChess, Arquitetura (Núcleo Hexagonal + Fatias Verticais), Comandos, graphify, Nunca, Referências Externas, Skills por Fase, This is NOT the Next.js you know (+1 more)

### Community 80 - "curriculum/trail-progress.ts"
Cohesion: 0.31
Nodes (7): LessonNodeStatus, computeLessonStatuses(), FlatLesson, flattenLessons(), lesson(), sections, unit()

### Community 81 - "DESIGN.md — Sistema Visual "Azure Royal & Tactical""
Cohesion: 0.25
Nodes (8): 1. Tokens Semânticos (Light Mode & Dark Mode), 2. Tipografia Tripla, 3. Física do Botão 3D Tátil (`JuicyButton` / `.btn-juicy`), 4. Orçamento de Viewport (`100dvh`) e Movimento de Peças, 5. Tabela de Daltonismo e Dupla Codificação de Setas, DESIGN.md — Sistema Visual "Azure Royal & Tactical", Tokens das 6 Seções (trilha), Tokens do Tabuleiro ("Azure Slate")

### Community 82 - "TrailProgressSnapshot"
Cohesion: 0.46
Nodes (7): EconomicEventInput, EconomicMutation, EconomicMutationFailure, EconomicMutationSuccess, EconomicState, GamificationProfile, TrailProgressSnapshot

### Community 83 - "ADR-001: Arquitetura Web PWA Monólito Modular com Núcleo Hexagonal Isolado"
Cohesion: 0.29
Nodes (6): ADR-001: Arquitetura Web PWA Monólito Modular com Núcleo Hexagonal Isolado, Alternativas Descartadas, Consequências, Contexto, Decisão, Governança Automatizada (*Fitness Functions*)

### Community 84 - "PRODUCT.md — AzureChess ("Duolingo de Xadrez")"
Cohesion: 0.29
Nodes (7): 1. Visão do Produto, 2. Elenco de Tutores e Bots ("A Guilda de Lápis-Lazúli"), 3. Roadmap Incremental em 5 Fases, 4. Currículo Pedagógico (6 Seções: 0 a 2000+ Elo), 5. Catálogo Inicial de Regras de Negócio (`RN01`–`RN12`), 6. Restrições Regulatórias e Fora de Escopo, PRODUCT.md — AzureChess ("Duolingo de Xadrez")

### Community 85 - "ff01-infra-imports.arch.test.ts"
Cohesion: 0.29
Nodes (4): config, require, Rule, rule

### Community 86 - "Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code)"
Cohesion: 0.33
Nodes (5): 0. Pré-requisito Obrigatório de Git Antes de Iniciar a Fase 3, 2. Invariantes Arquiteturais Inegociáveis, 4. Plano de PRs Graduais Recomendado (Todas contra `main`), 5. Gate Obrigatório de Verificação Antes de Cada PR, Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code)

### Community 87 - "current/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, GET(), handler, runtime, createCurrentLeagueHandler()

### Community 88 - "mistake/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, handler, POST(), runtime, createMistakeHandler()

## Knowledge Gaps
- **2 isolated node(s):** `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 481 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `chess/types.ts`, `createWebAudioSfxAdapter`, `contracts/index.ts`, `board-preferences-context.tsx`, `core/index.ts`, `package.json`, `auth-flow.test.ts`, `progress-route.test.ts`, `board-workbench.tsx`, `fs-curriculum-repository.ts`, `auth.ts`, `guest-session-bootstrap.tsx`, `TrailProgressPort`, `devDependencies`, `lesson-player-root.tsx`, `fs-curriculum-repository.ts`, `lesson-player.test.tsx`, `lesson-gamification.ts`, `league-engine.ts`, `hearts-engine.ts`, `trail-view.tsx`, `react`, `gamification-schema.ts`, `completeLesson`, `streak-engine.ts`, `interactive-chessboard.test.tsx`, `lesson-player.tsx`, `next`, `api-security.test.ts`, `createLocalTrailProgressAdapter`, `createGamificationHttpClient`, `query-provider-and-hud.test.tsx`, `repository-contract.ts`, `container.ts`, `preset-positions.ts`, `lesson-session.test.ts`, `guest-to-account.e2e.test.ts`, `JuicyButton`, `auth-schema.test.ts`, `@vitejs/plugin-react`, `curriculum/trail-progress.ts`, `ff01-infra-imports.arch.test.ts`?**
  _High betweenness centrality (0.199) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `completeLesson()` (e.g. with `.nowMs()` and `.getSnapshot()`) actually correct?**
  _`completeLesson()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AzureChess` be split into smaller, more focused modules?**
  _Cohesion score 0.08880666049953746 - nodes in this community are weakly interconnected._
- **Why does `ClockPort` connect `ClockPort` to `3. Escopo Completo da Fase 3`, `container.ts`, `Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code)`, `contracts/index.ts`, `use-cases/index.ts`, `ADR-001: Arquitetura Web PWA Monólito Modular com Núcleo Hexagonal Isolado`, `PRODUCT.md — AzureChess ("Duolingo de Xadrez")`, `Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code)`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `InteractiveChessboard()` (e.g. with `Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1)` and `O que já está pronto e testado (Fase 1 — 65/65 testes passando)`) actually correct?**
  _`InteractiveChessboard()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `vitest` be split into smaller, more focused modules?**
  _Cohesion score 0.135632183908046 - nodes in this community are weakly interconnected._
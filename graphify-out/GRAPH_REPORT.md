# Graph Report - AzureChess  (2026-12-02)

## Corpus Check
- 224 files · ~103,983 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 7, .example 1, .webmanifest 1)

## Summary
- 1325 nodes · 3202 edges · 76 communities (69 shown, 7 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 104 edges (avg confidence: 0.89)
- Token cost: 10,200 input · 4,100 output

## Graph Freshness
- Built from commit: `c6381d5e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AzureChess
- complete-lesson.ts
- drizzle-postgres.pg.ts
- types.ts
- createWebAudioSfxAdapter
- AGENTS.md — AzureChess
- use-cases/index.ts
- ci.yml
- contracts/index.ts
- compilerOptions
- board-preferences-context.tsx
- compilerOptions
- postgres
- lesson-session.ts
- package.json
- auth-flow.test.ts
- scripts
- aprender/page.tsx
- Engine UCI Isolada & Game Review Determinístico
- league-engine.ts
- board-workbench.tsx
- CLAUDE.md
- fs-curriculum-repository.ts
- design-system/page.tsx
- interactive-chessboard.tsx
- vitest
- postcss.config.mjs
- TrailProgressPort
- cn
- api-http.ts
- devDependencies
- dependencies
- eslint
- drizzle-gamification-repository.ts
- layout.tsx
- Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code)
- schema.ts
- fs-curriculum-repository.ts
- lesson-player.test.tsx
- container.ts
- core/index.ts
- create-auth.ts
- vitest
- DrizzleLeagueRepository
- hearts-engine.ts
- trail-view.tsx
- use-cases/types.ts
- db-drizzle-postgres/index.ts
- purchase/route.ts
- gamification-schema.ts
- fakeStorage
- streak-engine.ts
- curriculum-schema.ts
- chess-engine-rules.ts
- ff01-infra-imports.arch.test.ts
- auth.ts
- api-handlers.ts
- drizzle.config.ts
- in-memory-gamification-repository.ts
- local-trail-progress-adapter.ts
- createProgressStore
- audio-port.ts
- guest-to-account.e2e.test.ts
- @testing-library/jest-dom
- current/route.ts
- trail-view.test.tsx
- repository-contract.ts
- complete/route.ts
- mistake/route.ts
- schema-and-concurrency.ts
- api-deps.ts
- shop/route.ts
- validate-exercise.ts
- pgliteHarness
- rate-limit.ts
- @vitejs/plugin-react

## God Nodes (most connected - your core abstractions)
1. `vitest` - 49 edges
2. `completeLesson()` - 34 edges
3. `InteractiveChessboard()` - 29 edges
4. `GamificationProfile` - 23 edges
5. `GamificationUseCaseDeps` - 22 edges
6. `TrailProgressSnapshot` - 20 edges
7. `LessonPlayer()` - 20 edges
8. `react` - 20 edges
9. `compilerOptions` - 20 edges
10. `ShopItemId` - 19 edges

## Surprising Connections (you probably didn't know these)
- `Nunca` --references--> `ClockPort`  [INFERRED]
  AGENTS.md → src/contracts/clock-port.ts
- `2. Invariantes Arquiteturais Inegociáveis` --references--> `ClockPort`  [INFERRED]
  docs/superpowers/plans/2026-12-02-fase-3-gamificacao-auth-banco-handoff-claude.md → src/contracts/clock-port.ts
- `4. Plano de PRs Graduais Recomendado (Todas contra `main`)` --references--> `ClockPort`  [INFERRED]
  docs/superpowers/plans/2026-12-02-fase-3-gamificacao-auth-banco-handoff-claude.md → src/contracts/clock-port.ts
- `Bloco 3 — Better Auth (*Guest-First → Conta*) & APIs Protegidas (PR 3.3)` --references--> `ClockPort`  [INFERRED]
  docs/superpowers/plans/2026-12-02-fase-3-gamificacao-auth-banco-handoff-claude.md → src/contracts/clock-port.ts
- `5. Catálogo Inicial de Regras de Negócio (`RN01`–`RN12`)` --references--> `ClockPort`  [INFERRED]
  PRODUCT.md → src/contracts/clock-port.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Commercial-Safe MIT/BSD/CC0 & Isolated-UCI Chess Stack** — docs_superpowers_specs_2026_11_30_azurechess_master_design_adr_002_license_audit, docs_superpowers_specs_2026_11_30_azurechess_master_design_react_chessboard_mit, docs_superpowers_specs_2026_11_30_azurechess_master_design_chess_js_bsd, docs_superpowers_specs_2026_11_30_azurechess_master_design_stockfish_19_uci_worker, docs_superpowers_specs_2026_11_30_azurechess_master_design_maia2_mit_bots [EXTRACTED 1.00]
- **Pre-Feature Architecture & Quality Fitness Functions (FF-01 to FF-05)** — docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_01_02_core_boundaries, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_03_curriculum_integrity, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_04_05_bundle_test_guards, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_2_foundation_rails_ci, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_4_curriculum_validator [EXTRACTED 1.00]
- **Stack Client-Side de Tabuleiro Interativo e Motor de Xadrez** — docs_superpowers_specs_2026_11_30_especificacao_original_chessground, docs_superpowers_specs_2026_11_30_especificacao_original_chess_js, docs_superpowers_specs_2026_11_30_especificacao_original_stockfish_js, docs_superpowers_specs_2026_11_30_especificacao_original_motor_licoes_interativas, docs_superpowers_specs_2026_11_30_especificacao_original_tabuleiro_sandbox, docs_superpowers_specs_2026_11_30_especificacao_original_elenco_bots_humanizados [EXTRACTED 1.00]
- **Ciclo de Retenção, Gamificação e Revisão Estilo Duolingo** — docs_superpowers_specs_2026_11_30_especificacao_original_snake_path, docs_superpowers_specs_2026_11_30_especificacao_original_coracoes_energia, docs_superpowers_specs_2026_11_30_especificacao_original_ofensiva_streaks, docs_superpowers_specs_2026_11_30_especificacao_original_ligas_xp, docs_superpowers_specs_2026_11_30_especificacao_original_gemas_loja_missoes, docs_superpowers_specs_2026_11_30_especificacao_original_revisao_inteligente_srs [EXTRACTED 1.00]
- **Phase 1 Interactive Board Vertical Slice (Core, Design System, Audio, Board & Workbench)** — docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_3_chess_core, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_5_juicy_design_system, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_6_web_audio_sfx, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_7_interactive_chessboard, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_8_board_workbench [EXTRACTED 1.00]

## Communities (76 total, 7 thin omitted)

### Community 0 - "AzureChess"
Cohesion: 0.09
Nodes (37): Implementation Plan 1: Increment 0 (Rails + Graphify) & Phase 1 Board, Task 1: Canonical Docs (AGENTS/CLAUDE/PRODUCT/DESIGN), ADRs & Local Skills, Task 2: Next.js 15 PWA Bootstrap, Docker Postgres, Fitness Functions & Graphify Hook, Task 3: Pure FIDE Chess Core (src/core/chess & AudioSfxPort), Task 4: Zod ExerciseSchema & FF-03 Curriculum Integrity Validator, Task 5: Azure Royal CSS Tokens, BoardPreferencesProvider & JuicyButton, Task 6: Zero-Latency Web Audio SFX Adapter (web-audio-sfx-adapter), Task 7: Accessible InteractiveChessboard, SVG Arrow Palette & Promotion Dialog (+29 more)

### Community 1 - "complete-lesson.ts"
Cohesion: 0.18
Nodes (14): LessonCompletionReward, applyPlacementTestResult(), completeLesson(), computeLessonStatuses(), FlatLesson, flattenLessons(), Located, LOCKED_ERROR (+6 more)

### Community 2 - "drizzle-postgres.pg.ts"
Cohesion: 0.16
Nodes (11): drizzle-orm@^0.45.4, drizzle-orm, admin, adminUrl, testUrl, AUTO_PROVISION_USERS_SQL, CreateMigratedPgliteOptions, MIGRATIONS_FOLDER (+3 more)

### Community 3 - "types.ts"
Cohesion: 0.12
Nodes (13): ALL_SQUARES, ApplyMoveFailure, ApplyMoveResult, BoardPositionState, ChessMoveInput, GameStatus, LegalDestination, LoadPositionResult (+5 more)

### Community 4 - "createWebAudioSfxAdapter"
Cohesion: 0.21
Nodes (7): createWebAudioSfxAdapter(), ensureContext(), scheduleTone(), SOUND_RECIPES, ToneSpec, HomePage(), WorkbenchRoot()

### Community 5 - "AGENTS.md — AzureChess"
Cohesion: 0.05
Nodes (35): AGENTS.md — AzureChess, Arquitetura (Núcleo Hexagonal + Fatias Verticais), Comandos, graphify, Nunca, Referências Externas, Skills por Fase, This is NOT the Next.js you know (+27 more)

### Community 6 - "use-cases/index.ts"
Cohesion: 0.20
Nodes (19): CompleteLessonInput, getCurrentLeague(), HeartsStatus, recordMistake(), importLocalTrailSnapshot(), mergeProfiles(), migrateGuestProgress(), sanitizeTrailSnapshot() (+11 more)

### Community 7 - "ci.yml"
Cohesion: 0.06
Nodes (37): concurrency, cancel-in-progress, group, env, name, runs-on, services, steps (+29 more)

### Community 8 - "contracts/index.ts"
Cohesion: 0.13
Nodes (21): Exercise, LocalDateKeySchema, LessonPlayerData, LessonPlayerTutor, EloRange, EloRangeSchema, exerciseIdsSchema, LessonDefinition (+13 more)

### Community 9 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+14 more)

### Community 10 - "board-preferences-context.tsx"
Cohesion: 0.06
Nodes (30): Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1), DEFAULT_START_FEN, BoardInputMode, BoardInputModeSchema, BoardPreferencesContext, BoardPreferencesContextValue, BoardPreferencesProvider(), BoardPreferencesState (+22 more)

### Community 11 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, baseUrl, esModuleInterop, isolatedModules, lib, module, moduleResolution, noEmit (+11 more)

### Community 12 - "postgres"
Cohesion: 0.11
Nodes (18): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, container_name (+10 more)

### Community 13 - "lesson-session.ts"
Cohesion: 0.10
Nodes (37): AlternativeMoveValidatorPort, continueLesson(), createLessonSession(), evaluateMoveAnswer(), getCurrentCard(), getLessonProgress(), getLessonSummary(), getPresentedPosition() (+29 more)

### Community 14 - "package.json"
Cohesion: 0.13
Nodes (14): tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @types/node@^24.19.4, @types/react@^19.3.3, engines, node, name, private (+6 more)

### Community 15 - "auth-flow.test.ts"
Cohesion: 0.14
Nodes (16): AzureAuth, OnGuestLinked, authWith(), call(), CallOptions, cookieHeader(), failedSignIns(), Harness (+8 more)

### Community 16 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, build, db:generate, db:migrate, db:studio, dev, format, format:check (+7 more)

### Community 17 - "aprender/page.tsx"
Cohesion: 0.35
Nodes (6): TrailRoot(), AprenderPage(), metadata, getTrailProgressPort(), resetTrailProgressPortForTests(), TrailView()

### Community 18 - "Engine UCI Isolada & Game Review Determinístico"
Cohesion: 0.50
Nodes (3): 1. Isolamento GPLv3 & Protocolo UCI (`ADR-002`), 2. Curva Lichess `Win%` & Classificação de Lances (`RN09`–`RN10`), Engine UCI Isolada & Game Review Determinístico

### Community 19 - "league-engine.ts"
Cohesion: 0.17
Nodes (18): COHORT_MAX_SIZE, LEAGUE_TIERS, LeagueStandingEntry, LeagueZone, assertValidInstant(), CohortMemberInput, getIsoWeekBounds(), msUntilWeekEnd() (+10 more)

### Community 20 - "board-workbench.tsx"
Cohesion: 0.10
Nodes (21): ApplyMoveSuccess, BoardArrow, BoardOrientation, PieceColor, SquareHighlight, AudioSfxPort, BoardWorkbench(), handleLoadFenSubmit() (+13 more)

### Community 22 - "fs-curriculum-repository.ts"
Cohesion: 0.12
Nodes (26): getLessonPlayerData(), getPlacementPlayerData(), listLessonIds(), listPlacementSectionIds(), loadExercisesById(), loadTrailCatalog(), readJson(), resolveExercises() (+18 more)

### Community 23 - "design-system/page.tsx"
Cohesion: 0.11
Nodes (25): @testing-library/user-event@^14.6.13, react, @testing-library/user-event, DesignSystemToolbar(), ARROW_ROLES, ArrowPreviewSvg(), BUTTON_SIZES, BUTTON_VARIANTS (+17 more)

### Community 24 - "interactive-chessboard.tsx"
Cohesion: 0.11
Nodes (27): Square, BOARD_STYLE, buildArrowPathD(), buildSquareHighlightStyle(), DARK_NOTATION_STYLE, DARK_SQUARE_STYLE, describeSquare(), DROP_SQUARE_STYLE (+19 more)

### Community 25 - "vitest"
Cohesion: 0.19
Nodes (9): readSessionUser(), GET, handle(), POST, getAuth(), getAuthMemoryStore(), getSessionUser(), loadModules() (+1 more)

### Community 27 - "TrailProgressPort"
Cohesion: 0.13
Nodes (14): 1.1 Contratos em `src/contracts/`, 1.2 Máquina de Estados da Sessão de Lição (`src/core/curriculum/lesson-session.ts`), 1.3 Motor da Trilha Linear & Placement Test (`src/core/curriculum/trail-progress.ts`), 1. Pré-requisitos & Contexto Atual do Repositório, 2. Invariantes Arquiteturais Inegociáveis, 3. Escopo Completo da Fase 2, 4. Plano de PRs Graduais Recomendado (5 PRs Pequenas), 5. Gate Obrigatório de Verificação Antes de Cada PR (+6 more)

### Community 28 - "cn"
Cohesion: 0.14
Nodes (16): 1. Contexto Atual do Repositório (Pós-Fase 2 — 244/244 Testes Verdes), Pontos de extensão já preparados na Fase 2, Skills ativas nesta fase (conforme `AGENTS.md`), nextConfig, lucide-react, next, @testing-library/react, LessonSessionMode (+8 more)

### Community 29 - "api-http.ts"
Cohesion: 0.19
Nodes (21): createProfileHandler(), allowedOrigin(), BodyRead, canonicalJson(), createMutationHandler(), createReadHandler(), defaultLimiters, errorResponse() (+13 more)

### Community 30 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, dependency-cruiser@^18.9.0, @electric-sql/pglite@^0.6.1, jsdom@^31.0.1, prettier@^3.10.1, @testing-library/react@^16.3.3, @types/react-dom@^19.3.0, typescript@^5.9.3 (+9 more)

### Community 31 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, chess.js@^1.4.0, class-variance-authority@^0.7.1, clsx@^2.1.1, lucide-react@^1.85.0, next@^16.4.6, react@^19.3.1, react-chessboard@^5.12.4 (+9 more)

### Community 32 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9.39.5, eslint-config-next@^16.4.6, eslint, eslint-config-next

### Community 33 - "drizzle-gamification-repository.ts"
Cohesion: 0.14
Nodes (25): DrizzleGamificationRepository, ProfileRow, profileToValues(), readOwnedItems(), readState(), rowToProfile(), byId(), DrizzleTrailProgressRepository (+17 more)

### Community 34 - "layout.tsx"
Cohesion: 0.18
Nodes (10): fredoka, jetbrainsMono, metadata, nunito, RootLayout(), BOOLEAN_FIELDS, ENUM_FIELDS, getPreferencesBootstrapScript() (+2 more)

### Community 35 - "Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code)"
Cohesion: 0.17
Nodes (11): 0. Pré-requisito Obrigatório de Git Antes de Iniciar a Fase 3, 2. Invariantes Arquiteturais Inegociáveis, 3. Escopo Completo da Fase 3, 4. Plano de PRs Graduais Recomendado (Todas contra `main`), 5. Gate Obrigatório de Verificação Antes de Cada PR, Bloco 1 — Domínio Puro de Gamificação (`src/contracts/` + `src/core/gamification/`) (PR 3.1), Bloco 2 — PostgreSQL 16 + Drizzle ORM & Repositórios Transacionais (PR 3.2), Bloco 3 — Better Auth (*Guest-First → Conta*) & APIs Protegidas (PR 3.3) (+3 more)

### Community 36 - "schema.ts"
Cohesion: 0.17
Nodes (13): GUEST_DISPLAY_NAME, accounts, gamificationEvents, inList(), leagueCohorts, leagueMemberships, leagueXpEvents, sessions (+5 more)

### Community 37 - "fs-curriculum-repository.ts"
Cohesion: 0.08
Nodes (19): collectJsonFiles(), BIN, CONFIG, PROIBIDOS, REPO, Violation, checkCatalog(), collectGroups() (+11 more)

### Community 38 - "lesson-player.test.tsx"
Cohesion: 0.11
Nodes (13): LessonPlayerPorts, LessonPlayerProps, blunder, choice, choice2, createAudio(), createProgressPort(), guided (+5 more)

### Community 39 - "container.ts"
Cohesion: 0.21
Nodes (10): systemClock, createDb(), AppServices, getAppServices(), getMemoryRepositories(), MEMORY_KEY, MemoryRepos, onGuestLinked() (+2 more)

### Community 40 - "core/index.ts"
Cohesion: 0.12
Nodes (26): DEFAULT_HEART_REFILL_COST_GEMS, DEMOTION_SLOTS, PROMOTION_SLOTS, CATALOG_ITEMS, equipBoardTheme(), EquipResult, fail(), isBoardThemeId() (+18 more)

### Community 41 - "create-auth.ts"
Cohesion: 0.14
Nodes (21): ANONYMOUS_SIGN_IN_RATE_LIMIT, assertDisplayName(), createAuth(), GUEST_NAME, GuestLinkedInput, GuestLinkKind, guestLinkKindFromPath(), MEMORY_MODELS (+13 more)

### Community 42 - "vitest"
Cohesion: 0.15
Nodes (22): vitest, createInMemoryRepositories(), KeyedMutex, getIsoWeekKey(), claimOnce(), claimPractice(), completeLesson(), locate() (+14 more)

### Community 43 - "DrizzleLeagueRepository"
Cohesion: 0.33
Nodes (6): DrizzleLeagueRepository, toDisplayName(), toRecord(), IsoWeekKey, LeagueCohortRecord, LeagueMembership

### Community 44 - "hearts-engine.ts"
Cohesion: 0.23
Nodes (12): assertValidNow(), awardPracticeHeart(), computeRegeneratedHearts(), consumeHeart(), ConsumeHeartResult, HEART_REFILL_INTERVAL_MS, HeartsState, PracticeHeartResult (+4 more)

### Community 45 - "trail-view.tsx"
Cohesion: 0.12
Nodes (11): TrailViewProps, EMPTY_SNAPSHOT, FlatNode, isDone(), nodeColors(), SectionBlock(), SectionBlockProps, SINE_OFFSETS (+3 more)

### Community 46 - "use-cases/types.ts"
Cohesion: 0.19
Nodes (8): InMemoryRepositories, ClockPort, GamificationRepositoryPort, TrailProgressRepositoryPort, LeagueCohortView, LeagueRepositoryPort, GamificationUseCaseDeps, RepositoryContractSubject

### Community 47 - "db-drizzle-postgres/index.ts"
Cohesion: 0.21
Nodes (8): postgres@^4.2.0, postgres, CreateAuthOptions, CreateDbOptions, Db, DbHandle, schema, TestDb

### Community 48 - "purchase/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, handler, POST(), runtime, createPurchaseHandler()

### Community 49 - "gamification-schema.ts"
Cohesion: 0.11
Nodes (22): BOARD_THEME_IDS, BoardThemeId, BoardThemeIdSchema, DEFAULT_BOARD_THEME, DEFAULT_LEAGUE_TIER, DEFAULT_STREAK_TIMEZONE, GamificationProfileSchema, LeagueCohortViewSchema (+14 more)

### Community 51 - "streak-engine.ts"
Cohesion: 0.27
Nodes (10): applyDailyActivity(), assertValidNow(), DailyActivityResult, diffLocalDays(), EffectiveStreak, getEffectiveStreak(), isValidTimeZone(), keyToUtcDays() (+2 more)

### Community 52 - "curriculum-schema.ts"
Cohesion: 0.20
Nodes (10): ARROW_COLOR_TO_ROLE, ArrowColorSchema, ArrowRoleSchema, EXERCISE_TYPES, ExerciseArrowInputSchema, ExerciseInput, ExerciseType, ExerciseTypeSchema (+2 more)

### Community 53 - "chess-engine-rules.ts"
Cohesion: 0.33
Nodes (13): O que já está pronto e testado (Fase 1 — 65/65 testes passando), applyChessMove(), applyCoordinateMove(), buildMoveSuccess(), classifyMoveSound(), compareSquares(), extractBoardState(), getLegalMovesFromSquare() (+5 more)

### Community 54 - "ff01-infra-imports.arch.test.ts"
Cohesion: 0.29
Nodes (4): config, require, Rule, rule

### Community 55 - "auth.ts"
Cohesion: 0.21
Nodes (10): better-auth@^1.7.29, better-auth, ClientIpOptions, AuthConfigError, AuthEnv, csv(), isIpOrCidr(), MEMORY_STORE_KEY (+2 more)

### Community 56 - "api-handlers.ts"
Cohesion: 0.12
Nodes (15): SessionUser, completeLessonBody, createEquipHandler(), createMigrateGuestHandler(), equipBody, keyOnly, migrateBody, purchaseBody (+7 more)

### Community 57 - "drizzle.config.ts"
Cohesion: 0.40
Nodes (4): command, OFFLINE_COMMANDS, drizzle-kit@^0.31.11, drizzle-kit

### Community 58 - "in-memory-gamification-repository.ts"
Cohesion: 0.20
Nodes (12): zod, readTrail(), stateOf(), emptyTrail(), IN_MEMORY_DISPLAY_NAME, LedgerEntry, mergeTrail(), uniq() (+4 more)

### Community 59 - "local-trail-progress-adapter.ts"
Cohesion: 0.21
Nodes (9): cloneSnapshot(), createLocalTrailProgressAdapter(), LocalTrailProgressAdapterOptions, resolveDefaultStorage(), StorageLike, TRAIL_PROGRESS_STORAGE_KEY, createEmptyTrailProgress(), throwing (+1 more)

### Community 60 - "createProgressStore"
Cohesion: 0.40
Nodes (3): createProgressStore(), onVisibility(), refresh()

### Community 61 - "audio-port.ts"
Cohesion: 0.18
Nodes (7): 1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`), 2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`), Chess Core & Board (`chess.js` + `react-chessboard`), ChessSoundEvent, RecordedFilter, RecordedGain, RecordedOscillator

### Community 62 - "guest-to-account.e2e.test.ts"
Cohesion: 0.19
Nodes (9): completeLesson(), cookieOf(), firstLessons(), holder, request(), Routes, signInAnonymous(), signUp() (+1 more)

### Community 64 - "current/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, GET(), handler, runtime, createCurrentLeagueHandler()

### Community 66 - "repository-contract.ts"
Cohesion: 0.33
Nodes (4): defaultsProfile(), emptyTrail(), gainEvent(), runRepositoryContract()

### Community 67 - "complete/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, handler, POST(), runtime, createCompleteLessonHandler()

### Community 68 - "mistake/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, handler, POST(), runtime, createMistakeHandler()

### Community 69 - "schema-and-concurrency.ts"
Cohesion: 0.50
Nodes (6): isUniqueViolation(), createDrizzleRepositories(), expectRejects(), insertProfileRaw(), profile(), runSchemaAndConcurrencyTests()

### Community 70 - "api-deps.ts"
Cohesion: 0.16
Nodes (13): dynamic, GET(), handler, runtime, dynamic, handler, POST(), runtime (+5 more)

### Community 71 - "shop/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, GET(), handler, runtime, createShopHandler()

### Community 72 - "validate-exercise.ts"
Cohesion: 0.39
Nodes (7): ExerciseSchema, ExerciseIntegrityResult, orientationToTurn(), validateChoices(), validateExerciseIntegrity(), validateOrientationAndPreMove(), validateSolutions()

### Community 76 - "rate-limit.ts"
Cohesion: 0.25
Nodes (6): limiterFor(), createSlidingWindowLimiter(), sweep(), MUTATION_RATE_LIMIT, RateLimiter, RateLimitResult

## Knowledge Gaps
- **2 isolated node(s):** `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 415 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `complete-lesson.ts`, `drizzle-postgres.pg.ts`, `types.ts`, `contracts/index.ts`, `board-preferences-context.tsx`, `lesson-session.ts`, `package.json`, `auth-flow.test.ts`, `aprender/page.tsx`, `league-engine.ts`, `fs-curriculum-repository.ts`, `design-system/page.tsx`, `vitest`, `cn`, `devDependencies`, `layout.tsx`, `fs-curriculum-repository.ts`, `lesson-player.test.tsx`, `container.ts`, `core/index.ts`, `create-auth.ts`, `hearts-engine.ts`, `gamification-schema.ts`, `streak-engine.ts`, `ff01-infra-imports.arch.test.ts`, `api-handlers.ts`, `local-trail-progress-adapter.ts`, `audio-port.ts`, `guest-to-account.e2e.test.ts`, `trail-view.test.tsx`, `repository-contract.ts`, `schema-and-concurrency.ts`, `@vitejs/plugin-react`?**
  _High betweenness centrality (0.176) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `completeLesson()` (e.g. with `.nowMs()` and `.getSnapshot()`) actually correct?**
  _`completeLesson()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AzureChess` be split into smaller, more focused modules?**
  _Cohesion score 0.08880666049953746 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `in-memory-gamification-repository.ts` to `contracts/index.ts`, `board-preferences-context.tsx`, `package.json`, `gamification-schema.ts`, `curriculum-schema.ts`, `api-handlers.ts`, `api-http.ts`, `dependencies`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `InteractiveChessboard()` (e.g. with `Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1)` and `O que já está pronto e testado (Fase 1 — 65/65 testes passando)`) actually correct?**
  _`InteractiveChessboard()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `types.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12418300653594772 - nodes in this community are weakly interconnected._
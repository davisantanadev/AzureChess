# Graph Report - AzureChess  (2026-12-07)

## Corpus Check
- 324 files · ~149,519 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 7, .example 1, .webmanifest 1)

## Summary
- 1953 nodes · 4905 edges · 111 communities (100 shown, 11 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 145 edges (avg confidence: 0.89)
- Token cost: 10,200 input · 4,100 output

## Graph Freshness
- Built from commit: `f7a7c10a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AzureChess
- curriculum/trail-progress.ts
- vitest
- core/index.ts
- createWebAudioSfxAdapter
- account-root.tsx
- EnginePort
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
- gamification-schema.ts
- engine-bot-review-schema.test.ts
- rate-limit.ts
- board-workbench.tsx
- CLAUDE.md
- sign-up-form.tsx
- react
- interactive-chessboard.tsx
- auth.ts
- postcss.config.mjs
- react
- progress-sync.ts
- api-handlers.ts
- devDependencies
- dependencies
- shop-root.tsx
- drizzle-gamification-repository.ts
- lesson-player-root.tsx
- 3. Escopo Completo da Fase 3
- schema.ts
- trail-catalog.arch.test.ts
- lesson-player.test.tsx
- design-system/page.tsx
- @tanstack/react-query
- create-auth.ts
- league-engine.ts
- hearts-engine.ts
- shop-view.tsx
- trail-view.tsx
- use-cases/index.ts
- react
- @tanstack/react-query
- account/index.ts
- completeLesson
- streak-engine.ts
- drizzle-league-repository.ts
- trail-view.test.tsx
- lesson-player.tsx
- loja-page.test.tsx
- api-routes.test.ts
- drizzle.config.ts
- timezone-handler.ts
- leagues-view.tsx
- lesson-complete-screen.tsx
- trail-schema.test.ts
- createGamificationHttpClient
- @testing-library/jest-dom
- api-handlers.ts
- app/layout.tsx
- use-session-info.ts
- container.ts
- interactive-chessboard.test.tsx
- LessonPlayer
- api-deps.ts
- curriculum-schema.ts
- alternative-move-evaluator.test.ts
- auth.ts
- in-memory-gamification-repository.ts
- classify-move.test.ts
- curriculum-schema.ts
- design-system/page.tsx
- DESIGN.md — Sistema Visual "Azure Royal & Tactical"
- guest-to-account.e2e.test.ts
- TrailProgressPort
- PRODUCT.md — AzureChess ("Duolingo de Xadrez")
- auth-schema.test.ts
- progress-route.test.ts
- purchase-dialog.tsx
- ff01-infra-imports.arch.test.ts
- BoardPreferencesContextValue
- migrate-guest/route.ts
- @vitejs/plugin-react
- classify-move.ts
- createAuth
- @vitejs/plugin-react
- typescript@^5.9.3
- vite@^8.4.0
- opening-book-lite.ts
- local-trail-progress-adapter.ts
- ClockPort
- schema-and-concurrency.ts
- useBoardPreferences
- complete-lesson.ts
- AGENTS.md — AzureChess
- PRODUCT.md — AzureChess ("Duolingo de Xadrez")
- createProgressStore
- AccountView
- Decisão
- Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code)
- AzureChess — Regras de Orquestração e Arquitetura para o Kiro
- Engine UCI Isolada & Game Review Determinístico
- SectionBlockProps
- fakeStorage

## God Nodes (most connected - your core abstractions)
1. `vitest` - 86 edges
2. `react` - 50 edges
3. `applyChessMove()` - 33 edges
4. `JuicyButton` - 33 edges
5. `@testing-library/react` - 33 edges
6. `completeLesson()` - 32 edges
7. `InteractiveChessboard()` - 30 edges
8. `@tanstack/react-query` - 28 edges
9. `LessonPlayer()` - 27 edges
10. `TrailProgressSnapshot` - 26 edges

## Surprising Connections (you probably didn't know these)
- `1. Isolamento GPLv3 & Protocolo UCI (`ADR-002`)` --references--> `EnginePort`  [INFERRED]
  .agents/skills/chess-engine-uci-review/SKILL.md → src/contracts/engine-port.ts
- `Nunca` --references--> `ClockPort`  [INFERRED]
  AGENTS.md → src/contracts/clock-port.ts
- `4. Plano de PRs Graduais Recomendado (5 PRs Pequenas)` --references--> `TrailProgressPort`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/contracts/trail-progress-port.ts
- `5. Catálogo Inicial de Regras de Negócio (`RN01`–`RN12`)` --references--> `ClockPort`  [INFERRED]
  PRODUCT.md → src/contracts/clock-port.ts
- `Arquitetura (Núcleo Hexagonal + Fatias Verticais)` --references--> `BotPort`  [INFERRED]
  AGENTS.md → src/contracts/bot-port.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Commercial-Safe MIT/BSD/CC0 & Isolated-UCI Chess Stack** — docs_superpowers_specs_2026_11_30_azurechess_master_design_adr_002_license_audit, docs_superpowers_specs_2026_11_30_azurechess_master_design_react_chessboard_mit, docs_superpowers_specs_2026_11_30_azurechess_master_design_chess_js_bsd, docs_superpowers_specs_2026_11_30_azurechess_master_design_stockfish_19_uci_worker, docs_superpowers_specs_2026_11_30_azurechess_master_design_maia2_mit_bots [EXTRACTED 1.00]
- **Pre-Feature Architecture & Quality Fitness Functions (FF-01 to FF-05)** — docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_01_02_core_boundaries, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_03_curriculum_integrity, docs_superpowers_specs_2026_11_30_azurechess_master_design_ff_04_05_bundle_test_guards, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_2_foundation_rails_ci, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_4_curriculum_validator [EXTRACTED 1.00]
- **Stack Client-Side de Tabuleiro Interativo e Motor de Xadrez** — docs_superpowers_specs_2026_11_30_especificacao_original_chessground, docs_superpowers_specs_2026_11_30_especificacao_original_chess_js, docs_superpowers_specs_2026_11_30_especificacao_original_stockfish_js, docs_superpowers_specs_2026_11_30_especificacao_original_motor_licoes_interativas, docs_superpowers_specs_2026_11_30_especificacao_original_tabuleiro_sandbox, docs_superpowers_specs_2026_11_30_especificacao_original_elenco_bots_humanizados [EXTRACTED 1.00]
- **Ciclo de Retenção, Gamificação e Revisão Estilo Duolingo** — docs_superpowers_specs_2026_11_30_especificacao_original_snake_path, docs_superpowers_specs_2026_11_30_especificacao_original_coracoes_energia, docs_superpowers_specs_2026_11_30_especificacao_original_ofensiva_streaks, docs_superpowers_specs_2026_11_30_especificacao_original_ligas_xp, docs_superpowers_specs_2026_11_30_especificacao_original_gemas_loja_missoes, docs_superpowers_specs_2026_11_30_especificacao_original_revisao_inteligente_srs [EXTRACTED 1.00]
- **Phase 1 Interactive Board Vertical Slice (Core, Design System, Audio, Board & Workbench)** — docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_3_chess_core, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_5_juicy_design_system, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_6_web_audio_sfx, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_7_interactive_chessboard, docs_superpowers_plans_2026_11_30_incremento_0_e_fase_1_core_tabuleiro_task_8_board_workbench [EXTRACTED 1.00]

## Communities (111 total, 11 thin omitted)

### Community 0 - "AzureChess"
Cohesion: 0.09
Nodes (37): Implementation Plan 1: Increment 0 (Rails + Graphify) & Phase 1 Board, Task 1: Canonical Docs (AGENTS/CLAUDE/PRODUCT/DESIGN), ADRs & Local Skills, Task 2: Next.js 15 PWA Bootstrap, Docker Postgres, Fitness Functions & Graphify Hook, Task 3: Pure FIDE Chess Core (src/core/chess & AudioSfxPort), Task 4: Zod ExerciseSchema & FF-03 Curriculum Integrity Validator, Task 5: Azure Royal CSS Tokens, BoardPreferencesProvider & JuicyButton, Task 6: Zero-Latency Web Audio SFX Adapter (web-audio-sfx-adapter), Task 7: Accessible InteractiveChessboard, SVG Arrow Palette & Promotion Dialog (+29 more)

### Community 1 - "curriculum/trail-progress.ts"
Cohesion: 0.36
Nodes (6): computeLessonStatuses(), FlatLesson, flattenLessons(), lesson(), sections, unit()

### Community 2 - "vitest"
Cohesion: 0.14
Nodes (13): postgres@^4.2.0, postgres, Db, admin, adminUrl, testUrl, AUTO_PROVISION_USERS_SQL, CreateMigratedPgliteOptions (+5 more)

### Community 3 - "core/index.ts"
Cohesion: 0.08
Nodes (12): computeLessonReward(), LESSON_BASE_XP, LESSON_FIRST_COMPLETION_GEMS, LESSON_GOOD_ACCURACY_BONUS_XP, LESSON_GOOD_ACCURACY_THRESHOLD, LESSON_PERFECT_BONUS_XP, LESSON_PRACTICE_XP, LessonReward (+4 more)

### Community 4 - "createWebAudioSfxAdapter"
Cohesion: 0.11
Nodes (14): 1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`), 2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`), Chess Core & Board (`chess.js` + `react-chessboard`), createWebAudioSfxAdapter(), ensureContext(), scheduleTone(), SOUND_RECIPES, ToneSpec (+6 more)

### Community 5 - "account-root.tsx"
Cohesion: 0.10
Nodes (18): AttemptKeys, createAttemptKeys(), AccountRoot(), IDENTITY_QUERY_KEYS, readBrowserTimezone(), SIGN_OUT_CANCELLED, subscribeNoop(), useDetectedTimezone() (+10 more)

### Community 6 - "EnginePort"
Cohesion: 0.09
Nodes (23): ADR-002: Política de Licenciamento Comercial (MIT / BSD / CC0-1.0) e Isolamento de Engine GPLv3 via Protocolo UCI, Alternativas Descartadas, Consequências, Contexto, Decisão, Emenda 1 (2026-12-02): Apache-2.0 e Unlicense na Stack Permissiva, 0. Pré-requisito Obrigatório de Git & Conclusão da Fase 3, 1. Contexto & Skills Ativas da Fase 4 (+15 more)

### Community 7 - "ci.yml"
Cohesion: 0.06
Nodes (37): concurrency, cancel-in-progress, group, env, name, runs-on, services, steps (+29 more)

### Community 8 - "contracts/index.ts"
Cohesion: 0.10
Nodes (27): BOT_ASSIST_MODES, BOT_MOVE_SOURCES, BotAssistMode, BotAssistModeSchema, BotChooseMoveOptions, BotMoveResult, BotMoveResultSchema, BotMoveSource (+19 more)

### Community 9 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+14 more)

### Community 10 - "board-preferences-context.tsx"
Cohesion: 0.13
Nodes (14): BoardInputMode, BoardInputModeSchema, BoardPreferencesContext, BoardPreferencesState, emitStorageChange(), FALLBACK_PREFERENCES, getDefaultState(), parseStoredPreferences() (+6 more)

### Community 11 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, baseUrl, esModuleInterop, isolatedModules, lib, module, moduleResolution, noEmit (+11 more)

### Community 12 - "postgres"
Cohesion: 0.11
Nodes (18): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, container_name (+10 more)

### Community 13 - "core/index.ts"
Cohesion: 0.14
Nodes (19): AlternativeMoveValidatorPort, evaluateMoveAnswer(), getPresentedPosition(), LessonCard, LessonCardStatus, LessonFeedbackSound, LessonProgress, LessonRetry (+11 more)

### Community 14 - "package.json"
Cohesion: 0.13
Nodes (14): dependency-cruiser@^18.9.0, jsdom@^31.0.1, prettier@^3.10.1, @types/react@^19.3.3, engines, node, name, private (+6 more)

### Community 15 - "auth-flow.test.ts"
Cohesion: 0.26
Nodes (11): call(), CallOptions, cookieHeader(), failedSignIns(), HarnessFactory, nextEmail(), nextIp(), sessionHeaders() (+3 more)

### Community 16 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, build, db:generate, db:migrate, db:studio, dev, format, format:check (+7 more)

### Community 17 - "gamification-schema.ts"
Cohesion: 0.18
Nodes (10): DEFAULT_LEAGUE_TIER, LeagueStandingEntrySchema, LeagueZoneSchema, MAX_HEARTS, MAX_STREAK_FREEZES, ShopItemCategory, ShopItemCategorySchema, ShopItemSchema (+2 more)

### Community 18 - "engine-bot-review-schema.test.ts"
Cohesion: 0.09
Nodes (19): EngineAnalysisResult, EngineAnalysisResultSchema, EngineScoreSchema, MultiPvLineSchema, ClassificationCounts, ClassificationCountsSchema, colorSchema, countSchema (+11 more)

### Community 19 - "rate-limit.ts"
Cohesion: 0.25
Nodes (6): limiterFor(), createSlidingWindowLimiter(), sweep(), MUTATION_RATE_LIMIT, RateLimiter, RateLimitResult

### Community 20 - "board-workbench.tsx"
Cohesion: 0.10
Nodes (21): ApplyMoveSuccess, BoardArrow, BoardOrientation, PieceColor, SquareHighlight, AudioSfxPort, BoardWorkbench(), handleLoadFenSubmit() (+13 more)

### Community 22 - "sign-up-form.tsx"
Cohesion: 0.17
Nodes (18): AccountFieldName, ORDER, SignInForm(), ORDER, SignUpForm(), FormAlert(), TextField(), TextFieldProps (+10 more)

### Community 23 - "react"
Cohesion: 0.20
Nodes (10): react, UnsyncedSignOutDialog(), UnsyncedSignOutDialogProps, plural(), PurchaseDialog(), PurchaseDialogProps, isActivationKey(), JuicyButton (+2 more)

### Community 24 - "interactive-chessboard.tsx"
Cohesion: 0.11
Nodes (28): DEFAULT_START_FEN, Square, BOARD_STYLE, buildArrowPathD(), buildSquareHighlightStyle(), DARK_NOTATION_STYLE, DARK_SQUARE_STYLE, describeSquare() (+20 more)

### Community 25 - "auth.ts"
Cohesion: 0.19
Nodes (9): readSessionUser(), GET, handle(), POST, getAuth(), getAuthMemoryStore(), getSessionUser(), loadModules() (+1 more)

### Community 27 - "react"
Cohesion: 0.07
Nodes (28): AppAuthClient, authClient, AprenderLayout(), AuthErrorLike, ensureGuestSession(), EnsureGuestSessionOptions, EnsureGuestSessionResult, GuestAuthClient (+20 more)

### Community 28 - "progress-sync.ts"
Cohesion: 0.27
Nodes (9): isEmpty(), mergeTrailSnapshots(), ProgressSyncResult, sameSnapshot(), syncTrailProgress(), syncTrailProgressOnce(), memoryPort(), ok (+1 more)

### Community 29 - "api-handlers.ts"
Cohesion: 0.16
Nodes (20): allowedOrigin(), BodyRead, canonicalJson(), createMutationHandler(), createReadHandler(), defaultLimiters, errorResponse(), formatZodIssues() (+12 more)

### Community 30 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, @electric-sql/pglite@^0.6.1, eslint@^9.39.5, eslint-config-next@^16.4.6, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5, @testing-library/react@^16.3.3, @types/node@^24.19.4 (+9 more)

### Community 31 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, chess.js@^1.4.0, class-variance-authority@^0.7.1, clsx@^2.1.1, drizzle-orm@^0.45.4, lucide-react@^1.85.0, react@^19.3.1, react-chessboard@^5.12.4 (+10 more)

### Community 32 - "shop-root.tsx"
Cohesion: 0.08
Nodes (31): @testing-library/user-event@^14.6.13, @testing-library/user-event, newIdempotencyKey(), gamificationApi, GamificationHudSlot(), useSessionInfo(), canRetryGuestBootstrap(), runGuestBootstrap() (+23 more)

### Community 33 - "drizzle-gamification-repository.ts"
Cohesion: 0.15
Nodes (16): DrizzleGamificationRepository, ProfileRow, profileToValues(), readOwnedItems(), readState(), rowToProfile(), byId(), lockUser() (+8 more)

### Community 34 - "lesson-player-root.tsx"
Cohesion: 0.14
Nodes (18): @testing-library/react, TRAIL_PROGRESS_STORAGE_KEY, getPracticeHref(), LessonPlayerRoot(), subscribeNever(), useIsLessonCompleted(), getTrailProgressPort(), resetTrailProgressPortForTests() (+10 more)

### Community 35 - "3. Escopo Completo da Fase 3"
Cohesion: 0.29
Nodes (7): 3. Escopo Completo da Fase 3, Bloco 1 — Domínio Puro de Gamificação (`src/contracts/` + `src/core/gamification/`) (PR 3.1), Bloco 2 — PostgreSQL 16 + Drizzle ORM & Repositórios Transacionais (PR 3.2), Bloco 3 — Better Auth (*Guest-First → Conta*) & APIs Protegidas (PR 3.3), Bloco 4 — TanStack Query, HUD & Integração no `LessonPlayer` e Trilha (PR 3.4), Bloco 5 — Páginas `/loja`, `/ligas`, `/conta` & Temas Cosméticos no Tabuleiro (PR 3.5), anonymous()

### Community 36 - "schema.ts"
Cohesion: 0.14
Nodes (16): drizzle-orm, CreateDbOptions, DbHandle, DrizzleTrailProgressRepository, schema, accounts, inList(), leagueCohorts (+8 more)

### Community 37 - "trail-catalog.arch.test.ts"
Cohesion: 0.20
Nodes (13): checkCatalog(), collectGroups(), collectJsonFiles(), CURRICULUM_ROOT, ExerciseEntry, ExerciseGroup, ExerciseIndex, EXPECTED_TUTOR_BY_SECTION (+5 more)

### Community 38 - "lesson-player.test.tsx"
Cohesion: 0.14
Nodes (12): LessonPlayerProps, blunder, choice, choice2, createAudio(), createProgressPort(), guided, playMove (+4 more)

### Community 39 - "design-system/page.tsx"
Cohesion: 0.10
Nodes (35): O que já está pronto e testado (Fase 1 — 65/65 testes passando), ExerciseSchema, applyChessMove(), applyCoordinateMove(), buildMoveSuccess(), classifyMoveSound(), compareSquares(), extractBoardState() (+27 more)

### Community 40 - "@tanstack/react-query"
Cohesion: 0.06
Nodes (36): CallInit, EquipResponse, EquipResponseSchema, ErrorBodySchema, GamificationHttpClient, GamificationHttpClientOptions, GamificationHttpResult, HeartsResponse (+28 more)

### Community 41 - "create-auth.ts"
Cohesion: 0.16
Nodes (21): ANONYMOUS_SIGN_IN_RATE_LIMIT, assertDisplayName(), AzureAuth, CreateAuthOptions, GUEST_NAME, GuestLinkedInput, GuestLinkKind, guestLinkKindFromPath() (+13 more)

### Community 42 - "league-engine.ts"
Cohesion: 0.13
Nodes (19): IsoWeekKeySchema, LEAGUE_TIERS, LeagueZone, assertValidInstant(), CohortMemberInput, DEMOTION_SLOTS, getIsoWeekBounds(), msUntilWeekEnd() (+11 more)

### Community 43 - "hearts-engine.ts"
Cohesion: 0.13
Nodes (21): assertValidNow(), awardPracticeHeart(), computeRegeneratedHearts(), consumeHeart(), ConsumeHeartResult, DEFAULT_HEART_REFILL_COST_GEMS, HEART_REFILL_INTERVAL_MS, HeartsState (+13 more)

### Community 44 - "shop-view.tsx"
Cohesion: 0.12
Nodes (22): BoardThemeId, ShopItem, EquipOutcome, BoardThemePreview(), CELLS, describeShopError(), GENERIC_SHOP_ERROR, KNOWN_ERRORS (+14 more)

### Community 45 - "trail-view.tsx"
Cohesion: 0.17
Nodes (11): LessonDefinition, TrailViewProps, EMPTY_SNAPSHOT, FlatNode, isDone(), nodeColors(), SectionBlock(), SINE_OFFSETS (+3 more)

### Community 46 - "use-cases/index.ts"
Cohesion: 0.22
Nodes (21): SectionDefinition, CompleteLessonInput, getCurrentLeague(), HeartsStatus, recordMistake(), EMPTY_OUTCOME, importLocalTrailSnapshot(), mergeProfiles() (+13 more)

### Community 47 - "react"
Cohesion: 0.23
Nodes (10): ConnectedHud(), SlotProps, toHudData(), useGamificationHudData(), formatRefillWait(), GamificationHud(), GamificationHudComponentProps, GamificationHudData (+2 more)

### Community 48 - "@tanstack/react-query"
Cohesion: 0.31
Nodes (7): @tanstack/react-query, GamificationHttpError, createAppQueryClient(), QueryProvider(), shouldRetryQuery(), authMock, profile

### Community 49 - "account/index.ts"
Cohesion: 0.22
Nodes (17): AccountSummary(), show(), Stat(), AccountSessionView, AccountSummary, AuthActionResult, AuthErrorInput, SignInInput (+9 more)

### Community 50 - "completeLesson"
Cohesion: 0.15
Nodes (21): vitest, createInMemoryRepositories(), getIsoWeekKey(), completeLesson(), lessonBody, setup(), ALL_LESSONS, completeAll() (+13 more)

### Community 51 - "streak-engine.ts"
Cohesion: 0.17
Nodes (18): DEFAULT_STREAK_TIMEZONE, applyDailyActivity(), assertValidNow(), DailyActivityResult, diffLocalDays(), EffectiveStreak, getEffectiveStreak(), isValidTimeZone() (+10 more)

### Community 52 - "drizzle-league-repository.ts"
Cohesion: 0.19
Nodes (14): DrizzleLeagueRepository, GUEST_DISPLAY_NAME, toDisplayName(), toRecord(), leagueMemberships, leagueXpEvents, users, COHORT_MAX_SIZE (+6 more)

### Community 54 - "lesson-player.tsx"
Cohesion: 0.13
Nodes (13): LessonCompletionReward, StoredLessonResult, LessonPlayerComponentProps, LessonGamificationPort, answer(), choiceExercise(), fakePort(), finishCorrectly() (+5 more)

### Community 55 - "loja-page.test.tsx"
Cohesion: 0.06
Nodes (40): nextConfig, next@^16.4.6, next, getLessonPlayerData(), getPlacementPlayerData(), listLessonIds(), listPlacementSectionIds(), loadExercisesById() (+32 more)

### Community 56 - "api-routes.test.ts"
Cohesion: 0.20
Nodes (8): dynamic, handler, POST(), runtime, createEquipHandler(), createProfileHandler(), lessonBody, setup()

### Community 57 - "drizzle.config.ts"
Cohesion: 0.40
Nodes (4): command, OFFLINE_COMMANDS, drizzle-kit@^0.31.11, drizzle-kit

### Community 58 - "timezone-handler.ts"
Cohesion: 0.15
Nodes (9): dynamic, handler, POST(), runtime, ApiHandler, idempotencyKeyField, createTimezoneHandler(), timezoneBody (+1 more)

### Community 59 - "leagues-view.tsx"
Cohesion: 0.23
Nodes (12): LeagueCohortView, LeagueStandingEntry, formatTimeRemaining(), LEAGUE_TIER_LABELS, LEAGUE_TIER_ORDER, LeaguesView(), LeaguesViewProps, Standings() (+4 more)

### Community 60 - "lesson-complete-screen.tsx"
Cohesion: 0.20
Nodes (14): 1. Contexto Atual do Repositório (Pós-Fase 2 — 244/244 Testes Verdes), Pontos de extensão já preparados na Fase 2, Skills ativas nesta fase (conforme `AGENTS.md`), LessonSessionMode, LessonSummary, dayLabel(), LessonCompleteScreen(), LessonCompleteScreenProps (+6 more)

### Community 61 - "trail-schema.test.ts"
Cohesion: 0.27
Nodes (6): EloRangeSchema, validateTrailCatalog(), makeLesson(), makeSection(), Mutable, section2()

### Community 62 - "createGamificationHttpClient"
Cohesion: 0.19
Nodes (6): createGamificationHttpClient(), call(), query(), hearts, reward, setup()

### Community 64 - "api-handlers.ts"
Cohesion: 0.12
Nodes (11): dynamic, GET(), handler, runtime, completeLessonBody, createCurrentLeagueHandler(), equipBody, keyOnly (+3 more)

### Community 65 - "app/layout.tsx"
Cohesion: 0.09
Nodes (26): applyBoardTheme(), BoardThemeSync(), clearBoardThemeCache(), selectHasSession(), selectNoSessionSettled(), writeThemeCache(), fredoka, jetbrainsMono (+18 more)

### Community 66 - "use-session-info.ts"
Cohesion: 0.33
Nodes (6): dynamic, handler, POST(), runtime, createCompleteLessonHandler(), routes()

### Community 67 - "container.ts"
Cohesion: 0.27
Nodes (8): createDb(), AppServices, getAppServices(), getMemoryRepositories(), MEMORY_KEY, MemoryRepos, onGuestLinked(), getDatabase()

### Community 68 - "interactive-chessboard.test.tsx"
Cohesion: 0.19
Nodes (11): Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1), BoardPreferencesProvider(), readRawPreferences(), ControlledBoard(), dragSquareToSquare(), getDraggableOnSquare(), getSquareCenter(), Harness() (+3 more)

### Community 69 - "LessonPlayer"
Cohesion: 0.14
Nodes (17): continueLesson(), createLessonSession(), getLessonProgress(), getLessonSummary(), applyPlacementTestResult(), completeLesson(), AnswerPosition, ChoiceList() (+9 more)

### Community 70 - "api-deps.ts"
Cohesion: 0.21
Nodes (10): dynamic, GET(), handler, runtime, dynamic, handler, POST(), runtime (+2 more)

### Community 71 - "curriculum-schema.ts"
Cohesion: 0.36
Nodes (8): getCurrentCard(), blunder(), choice(), deepFreeze(), make(), mustCard(), play(), theory()

### Community 72 - "alternative-move-evaluator.test.ts"
Cohesion: 0.24
Nodes (6): EngineEvaluateOptions, createFakeEngine(), EngineCall, fenAfter(), ResultTransform, scores()

### Community 73 - "auth.ts"
Cohesion: 0.26
Nodes (8): ClientIpOptions, AuthConfigError, AuthEnv, csv(), isIpOrCidr(), MEMORY_STORE_KEY, readAuthEnv(), readIpEnv()

### Community 74 - "in-memory-gamification-repository.ts"
Cohesion: 0.11
Nodes (28): readTrail(), stateOf(), emptyTrail(), IN_MEMORY_DISPLAY_NAME, InMemoryRepositories, KeyedMutex, LedgerEntry, mergeTrail() (+20 more)

### Community 75 - "classify-move.test.ts"
Cohesion: 0.20
Nodes (11): cp(), line(), makeReviewedMove(), play(), playLine(), QUIET_FEN_BEFORE, QUIET_PLAY, quietInput() (+3 more)

### Community 76 - "curriculum-schema.ts"
Cohesion: 0.14
Nodes (13): zod, ARROW_COLOR_TO_ROLE, ArrowColorSchema, ArrowRoleSchema, Exercise, EXERCISE_TYPES, ExerciseArrowInputSchema, ExerciseInput (+5 more)

### Community 77 - "design-system/page.tsx"
Cohesion: 0.11
Nodes (20): lucide-react, DesignSystemToolbar(), ARROW_ROLES, ArrowPreviewSvg(), BOARD_THEMES, BUTTON_SIZES, BUTTON_VARIANTS, COLOR_TOKENS (+12 more)

### Community 78 - "DESIGN.md — Sistema Visual "Azure Royal & Tactical""
Cohesion: 0.22
Nodes (9): 1. Tokens Semânticos (Light Mode & Dark Mode), 2. Tipografia Tripla, 3. Física do Botão 3D Tátil (`JuicyButton` / `.btn-juicy`), 4. Orçamento de Viewport (`100dvh`) e Movimento de Peças, 5. Tabela de Daltonismo e Dupla Codificação de Setas, DESIGN.md — Sistema Visual "Azure Royal & Tactical", Temas de Tabuleiro (Loja), Tokens das 6 Seções (trilha) (+1 more)

### Community 79 - "guest-to-account.e2e.test.ts"
Cohesion: 0.21
Nodes (9): completeLesson(), cookieOf(), firstLessons(), holder, request(), Routes, signInAnonymous(), signUp() (+1 more)

### Community 80 - "TrailProgressPort"
Cohesion: 0.16
Nodes (11): 1.1 Contratos em `src/contracts/`, 1.2 Máquina de Estados da Sessão de Lição (`src/core/curriculum/lesson-session.ts`), 1.3 Motor da Trilha Linear & Placement Test (`src/core/curriculum/trail-progress.ts`), 3. Escopo Completo da Fase 2, Bloco 1 — Contratos & Domínio Puro do Motor de Lições e Trilha (PR 2.2), Bloco 2 — Currículo Real das Seções 1 e 2 (`0–800 Elo`) Validado por `FF-03` (PR 2.3), Bloco 3 — Feature `lesson-player` (`src/features/lesson-player/`) (PR 2.4), Bloco 4 — Feature `trail` ("Snake Path") & Navegação Global (PR 2.5) (+3 more)

### Community 81 - "PRODUCT.md — AzureChess ("Duolingo de Xadrez")"
Cohesion: 0.33
Nodes (7): errorMessage(), TimezoneSelector(), save(), TimezoneSelectorProps, buildTimezoneOptions(), TIMEZONE_LOCKED_MESSAGE, TIMEZONE_OPTIONS

### Community 82 - "auth-schema.test.ts"
Cohesion: 0.33
Nodes (3): better-auth@^1.7.29, better-auth, options

### Community 83 - "progress-route.test.ts"
Cohesion: 0.25
Nodes (7): dynamic, GET(), handler, runtime, ApiDeps, createProgressHandler(), setup()

### Community 84 - "purchase-dialog.tsx"
Cohesion: 0.40
Nodes (5): dynamic, GET(), handler, runtime, createShopHandler()

### Community 85 - "ff01-infra-imports.arch.test.ts"
Cohesion: 0.29
Nodes (4): config, require, Rule, rule

### Community 87 - "migrate-guest/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, handler, POST(), runtime, createMigrateGuestHandler()

### Community 88 - "@vitejs/plugin-react"
Cohesion: 0.40
Nodes (5): dynamic, handler, POST(), runtime, createMistakeHandler()

### Community 89 - "classify-move.ts"
Cohesion: 0.12
Nodes (28): EngineScore, MoveClassification, createEngineAlternativeMoveValidator(), isEquivalentWinningMove(), winPercentOfMove(), EngineAlternativeMoveValidatorOptions, bestMoveSan(), buildExplanation() (+20 more)

### Community 90 - "createAuth"
Cohesion: 0.18
Nodes (7): createAuth(), sessionIsAnonymous(), toBetterAuthIpOptions(), withMemoryTables(), authWith(), memoryHarness(), pgliteHarness()

### Community 94 - "opening-book-lite.ts"
Cohesion: 0.24
Nodes (12): BOOK_INDEX, BOOK_LINES, bookKey(), BookLine, buildBook(), findOpeningBookMove(), isOpeningBookMove(), normalizeFen() (+4 more)

### Community 95 - "local-trail-progress-adapter.ts"
Cohesion: 0.26
Nodes (7): cloneSnapshot(), createLocalTrailProgressAdapter(), LocalTrailProgressAdapterOptions, resolveDefaultStorage(), StorageLike, createEmptyTrailProgress(), throwing

### Community 96 - "ClockPort"
Cohesion: 0.24
Nodes (7): 0. Pré-requisito Obrigatório de Git Antes de Iniciar a Fase 3, 2. Invariantes Arquiteturais Inegociáveis, 4. Plano de PRs Graduais Recomendado (Todas contra `main`), 5. Gate Obrigatório de Verificação Antes de Cada PR, Plano & Handoff Executivo — Fase 3 do AzureChess (para Claude Code), systemClock, ClockPort

### Community 97 - "schema-and-concurrency.ts"
Cohesion: 0.42
Nodes (6): isUniqueViolation(), createDrizzleRepositories(), expectRejects(), insertProfileRaw(), profile(), runSchemaAndConcurrencyTests()

### Community 98 - "useBoardPreferences"
Cohesion: 0.28
Nodes (7): useBoardPreferences(), JuicyButtonSize, JuicyButtonVariant, Probe(), PreferencesHarness(), SIZES, VARIANTS

### Community 99 - "complete-lesson.ts"
Cohesion: 0.29
Nodes (7): claimOnce(), claimPractice(), locate(), Located, LOCKED_ERROR, PRACTICE_DAILY_SLOTS, PRACTICE_DAILY_XP_CAP

### Community 100 - "AGENTS.md — AzureChess"
Cohesion: 0.29
Nodes (7): AGENTS.md — AzureChess, Arquitetura (Núcleo Hexagonal + Fatias Verticais), Comandos, graphify, Nunca, Referências Externas, Skills por Fase

### Community 101 - "PRODUCT.md — AzureChess ("Duolingo de Xadrez")"
Cohesion: 0.29
Nodes (7): 1. Visão do Produto, 2. Elenco de Tutores e Bots ("A Guilda de Lápis-Lazúli"), 3. Roadmap Incremental em 5 Fases, 4. Currículo Pedagógico (6 Seções: 0 a 2000+ Elo), 5. Catálogo Inicial de Regras de Negócio (`RN01`–`RN12`), 6. Restrições Regulatórias e Fora de Escopo, PRODUCT.md — AzureChess ("Duolingo de Xadrez")

### Community 102 - "createProgressStore"
Cohesion: 0.33
Nodes (3): createProgressStore(), onVisibility(), refresh()

### Community 103 - "AccountView"
Cohesion: 0.29
Nodes (4): AccountView(), MemberCard(), Harness(), setup()

### Community 105 - "Decisão"
Cohesion: 0.33
Nodes (6): ADR-001: Arquitetura Web PWA Monólito Modular com Núcleo Hexagonal Isolado, Alternativas Descartadas, Consequências, Contexto, Decisão, Governança Automatizada (*Fitness Functions*)

### Community 106 - "Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code)"
Cohesion: 0.33
Nodes (5): 1. Pré-requisitos & Contexto Atual do Repositório, 2. Invariantes Arquiteturais Inegociáveis, 4. Plano de PRs Graduais Recomendado (5 PRs Pequenas), 5. Gate Obrigatório de Verificação Antes de Cada PR, Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code)

### Community 107 - "AzureChess — Regras de Orquestração e Arquitetura para o Kiro"
Cohesion: 0.40
Nodes (5): AzureChess — Regras de Orquestração e Arquitetura para o Kiro, Documentação Canônica (leia antes de alterar código), Gate Obrigatório Antes de Concluir/Abrir PR, Invariantes Arquiteturais e de Licenciamento (`FF-01`–`FF-04`), Protocolo Obrigatório do Graphify

### Community 108 - "Engine UCI Isolada & Game Review Determinístico"
Cohesion: 0.50
Nodes (3): 1. Isolamento GPLv3 & Protocolo UCI (`ADR-002`), 2. Curva Lichess `Win%` & Classificação de Lances (`RN09`–`RN10`), Engine UCI Isolada & Game Review Determinístico

## Knowledge Gaps
- **2 isolated node(s):** `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 622 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `completeLesson` to `curriculum/trail-progress.ts`, `vitest`, `core/index.ts`, `createWebAudioSfxAdapter`, `account-root.tsx`, `contracts/index.ts`, `package.json`, `auth-flow.test.ts`, `gamification-schema.ts`, `engine-bot-review-schema.test.ts`, `board-workbench.tsx`, `interactive-chessboard.tsx`, `auth.ts`, `react`, `progress-sync.ts`, `devDependencies`, `shop-root.tsx`, `lesson-player-root.tsx`, `trail-catalog.arch.test.ts`, `lesson-player.test.tsx`, `design-system/page.tsx`, `@tanstack/react-query`, `league-engine.ts`, `hearts-engine.ts`, `react`, `@tanstack/react-query`, `account/index.ts`, `streak-engine.ts`, `trail-view.test.tsx`, `lesson-player.tsx`, `loja-page.test.tsx`, `api-routes.test.ts`, `timezone-handler.ts`, `leagues-view.tsx`, `trail-schema.test.ts`, `createGamificationHttpClient`, `app/layout.tsx`, `container.ts`, `interactive-chessboard.test.tsx`, `curriculum-schema.ts`, `alternative-move-evaluator.test.ts`, `in-memory-gamification-repository.ts`, `classify-move.test.ts`, `design-system/page.tsx`, `guest-to-account.e2e.test.ts`, `auth-schema.test.ts`, `progress-route.test.ts`, `ff01-infra-imports.arch.test.ts`, `classify-move.ts`, `@vitejs/plugin-react`, `opening-book-lite.ts`, `local-trail-progress-adapter.ts`, `schema-and-concurrency.ts`, `useBoardPreferences`?**
  _High betweenness centrality (0.220) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `applyChessMove()` (e.g. with `2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`)` and `O que já está pronto e testado (Fase 1 — 65/65 testes passando)`) actually correct?**
  _`applyChessMove()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AzureChess` be split into smaller, more focused modules?**
  _Cohesion score 0.08880666049953746 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `createWebAudioSfxAdapter`, `account-root.tsx`, `board-preferences-context.tsx`, `package.json`, `board-workbench.tsx`, `sign-up-form.tsx`, `interactive-chessboard.tsx`, `react`, `dependencies`, `shop-root.tsx`, `lesson-player-root.tsx`, `lesson-player.test.tsx`, `shop-view.tsx`, `trail-view.tsx`, `react`, `@tanstack/react-query`, `account/index.ts`, `trail-view.test.tsx`, `lesson-player.tsx`, `loja-page.test.tsx`, `leagues-view.tsx`, `lesson-complete-screen.tsx`, `app/layout.tsx`, `interactive-chessboard.test.tsx`, `LessonPlayer`, `design-system/page.tsx`, `PRODUCT.md — AzureChess ("Duolingo de Xadrez")`, `useBoardPreferences`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Should `vitest` be split into smaller, more focused modules?**
  _Cohesion score 0.1437908496732026 - nodes in this community are weakly interconnected._
- **Why does `ClockPort` connect `ClockPort` to `3. Escopo Completo da Fase 3`, `AGENTS.md — AzureChess`, `PRODUCT.md — AzureChess ("Duolingo de Xadrez")`, `contracts/index.ts`, `Decisão`, `Plano & Handoff Executivo — Fase 2 do AzureChess (para Claude Code)`, `AzureChess — Regras de Orquestração e Arquitetura para o Kiro`, `use-cases/index.ts`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
# Graph Report - AzureChess  (2026-12-02)

## Corpus Check
- 311 files · ~139,184 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 7, .example 1, .webmanifest 1)

## Summary
- 1834 nodes · 4530 edges · 92 communities (85 shown, 7 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 122 edges (avg confidence: 0.88)
- Token cost: 10,200 input · 4,100 output

## Graph Freshness
- Built from commit: `6c0ef3b9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AzureChess
- complete-lesson.ts
- vitest
- chess/types.ts
- createWebAudioSfxAdapter
- account-root.tsx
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
- fs-curriculum-repository.ts
- Engine UCI Isolada & Game Review Determinístico
- rate-limit.ts
- board-workbench.tsx
- CLAUDE.md
- sign-up-form.tsx
- JuicyButton
- interactive-chessboard.tsx
- auth.ts
- postcss.config.mjs
- guest-session-bootstrap.tsx
- progress-sync.ts
- api-http.ts
- devDependencies
- dependencies
- eslint
- drizzle-gamification-repository.ts
- lesson-player-root.tsx
- 3. Escopo Completo da Fase 3
- schema.ts
- trail-catalog.arch.test.ts
- lesson-player.test.tsx
- chess/types.ts
- @tanstack/react-query
- create-auth.ts
- league-engine.ts
- core/index.ts
- shop-view.tsx
- trail-view.tsx
- use-cases/index.ts
- react
- shop-root.tsx
- account/index.ts
- completeLesson
- streak-engine.ts
- drizzle-league-repository.ts
- local-trail-progress-adapter.ts
- lesson-player.tsx
- loja-page.test.tsx
- api-security.test.ts
- drizzle.config.ts
- in-memory-gamification-repository.ts
- leagues-view.tsx
- lesson-complete-screen.tsx
- trail-schema.test.ts
- gamification-http-client.ts
- @testing-library/jest-dom
- api-handlers.ts
- board-theme-sync.tsx
- complete/route.ts
- container.ts
- preset-positions.ts
- LessonPlayer
- api-deps.ts
- lesson-session.test.ts
- curriculum/trail-progress.ts
- auth.ts
- repository-contract.ts
- @tailwindcss/postcss@^4.3.5
- equip/route.ts
- vitest
- AGENTS.md — AzureChess
- guest-to-account.e2e.test.ts
- 3. Escopo Completo da Fase 2
- timezone-selector.tsx
- auth-schema.test.ts
- profile/route.ts
- shop/route.ts
- ff01-infra-imports.arch.test.ts
- 2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`)
- requestHint
- mistake/route.ts
- .subscribe
- memoryHarness
- pgliteHarness

## God Nodes (most connected - your core abstractions)
1. `vitest` - 81 edges
2. `react` - 50 edges
3. `completeLesson()` - 35 edges
4. `JuicyButton` - 33 edges
5. `@testing-library/react` - 33 edges
6. `InteractiveChessboard()` - 30 edges
7. `@tanstack/react-query` - 28 edges
8. `LessonPlayer()` - 27 edges
9. `cn()` - 26 edges
10. `GamificationUseCaseDeps` - 23 edges

## Surprising Connections (you probably didn't know these)
- `1.3 Motor da Trilha Linear & Placement Test (`src/core/curriculum/trail-progress.ts`)` --references--> `TrailProgressPort`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/contracts/trail-progress-port.ts
- `4. Plano de PRs Graduais Recomendado (5 PRs Pequenas)` --references--> `TrailProgressPort`  [INFERRED]
  docs/superpowers/plans/2026-12-01-fase-2-motor-licoes-trilha-handoff-claude.md → src/contracts/trail-progress-port.ts
- `Nunca` --references--> `ClockPort`  [INFERRED]
  AGENTS.md → src/contracts/clock-port.ts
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

## Communities (92 total, 7 thin omitted)

### Community 0 - "AzureChess"
Cohesion: 0.09
Nodes (37): Implementation Plan 1: Increment 0 (Rails + Graphify) & Phase 1 Board, Task 1: Canonical Docs (AGENTS/CLAUDE/PRODUCT/DESIGN), ADRs & Local Skills, Task 2: Next.js 15 PWA Bootstrap, Docker Postgres, Fitness Functions & Graphify Hook, Task 3: Pure FIDE Chess Core (src/core/chess & AudioSfxPort), Task 4: Zod ExerciseSchema & FF-03 Curriculum Integrity Validator, Task 5: Azure Royal CSS Tokens, BoardPreferencesProvider & JuicyButton, Task 6: Zero-Latency Web Audio SFX Adapter (web-audio-sfx-adapter), Task 7: Accessible InteractiveChessboard, SVG Arrow Palette & Promotion Dialog (+29 more)

### Community 1 - "complete-lesson.ts"
Cohesion: 0.19
Nodes (15): LessonCompletionReward, applyPlacementTestResult(), completeLesson(), awardPracticeHeart(), claimOnce(), claimPractice(), completeLesson(), locate() (+7 more)

### Community 2 - "vitest"
Cohesion: 0.09
Nodes (25): postgres@^4.2.0, postgres, createDb(), CreateDbOptions, Db, DbHandle, isUniqueViolation(), DrizzleTrailProgressRepository (+17 more)

### Community 3 - "chess/types.ts"
Cohesion: 0.22
Nodes (20): O que já está pronto e testado (Fase 1 — 65/65 testes passando), applyChessMove(), applyCoordinateMove(), buildMoveSuccess(), classifyMoveSound(), compareSquares(), extractBoardState(), getLegalMovesFromSquare() (+12 more)

### Community 4 - "createWebAudioSfxAdapter"
Cohesion: 0.14
Nodes (10): createWebAudioSfxAdapter(), ensureContext(), scheduleTone(), SOUND_RECIPES, ToneSpec, HomePage(), WorkbenchRoot(), RecordedFilter (+2 more)

### Community 5 - "account-root.tsx"
Cohesion: 0.05
Nodes (24): AttemptKeys, createAttemptKeys(), newIdempotencyKey(), AccountRoot(), IDENTITY_QUERY_KEYS, readBrowserTimezone(), SIGN_OUT_CANCELLED, subscribeNoop() (+16 more)

### Community 6 - "Plano & Handoff Executivo — Fase 4 do AzureChess (para Claude Code)"
Cohesion: 0.14
Nodes (13): 0. Pré-requisito Obrigatório de Git & Conclusão da Fase 3, 1. Contexto & Skills Ativas da Fase 4, 2. Invariantes Arquiteturais e de Licenciamento Inegociáveis, 3. Escopo Completo da Fase 4, 4. Plano de PRs Graduais Recomendado (Todas contra `main`), 5. Gate Obrigatório de Verificação Antes de Cada PR, Bloco 1 — Contratos (`EnginePort`, `BotPort`) & Domínio Puro de Game Review + `RN02` (PR 4.1), Bloco 2 — Adapter Stockfish 19 Lite UCI Isolado & Integração `RN02` (PR 4.2) (+5 more)

### Community 7 - "ci.yml"
Cohesion: 0.06
Nodes (37): concurrency, cancel-in-progress, group, env, name, runs-on, services, steps (+29 more)

### Community 8 - "contracts/index.ts"
Cohesion: 0.08
Nodes (35): zod@^4.6.7, zod, ARROW_COLOR_TO_ROLE, ArrowColorSchema, ArrowRoleSchema, Exercise, EXERCISE_TYPES, ExerciseArrowInputSchema (+27 more)

### Community 9 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+14 more)

### Community 10 - "board-preferences-context.tsx"
Cohesion: 0.07
Nodes (29): Bloco 0 — Polimentos de Acessibilidade & Hardening da Fase 1 (PR 2.1), ApplyMoveSuccess, BoardInputMode, BoardInputModeSchema, BoardPreferencesContext, BoardPreferencesContextValue, BoardPreferencesProvider(), BoardPreferencesState (+21 more)

### Community 11 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, baseUrl, esModuleInterop, isolatedModules, lib, module, moduleResolution, noEmit (+11 more)

### Community 12 - "postgres"
Cohesion: 0.11
Nodes (18): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, container_name (+10 more)

### Community 13 - "core/index.ts"
Cohesion: 0.13
Nodes (20): 1.1 Contratos em `src/contracts/`, AlternativeMoveValidatorPort, evaluateMoveAnswer(), getPresentedPosition(), LessonCard, LessonCardStatus, LessonFeedbackSound, LessonProgress (+12 more)

### Community 14 - "package.json"
Cohesion: 0.13
Nodes (14): @types/node@^24.19.4, @types/react@^19.3.3, @types/react-dom@^19.3.0, vite@^8.4.0, engines, node, name, private (+6 more)

### Community 15 - "auth-flow.test.ts"
Cohesion: 0.21
Nodes (14): AzureAuth, OnGuestLinked, call(), CallOptions, cookieHeader(), failedSignIns(), Harness, HarnessFactory (+6 more)

### Community 16 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, build, db:generate, db:migrate, db:studio, dev, format, format:check (+7 more)

### Community 17 - "fs-curriculum-repository.ts"
Cohesion: 0.18
Nodes (20): getLessonPlayerData(), getPlacementPlayerData(), listLessonIds(), listPlacementSectionIds(), loadExercisesById(), loadTrailCatalog(), readJson(), resolveExercises() (+12 more)

### Community 18 - "Engine UCI Isolada & Game Review Determinístico"
Cohesion: 0.50
Nodes (3): 1. Isolamento GPLv3 & Protocolo UCI (`ADR-002`), 2. Curva Lichess `Win%` & Classificação de Lances (`RN09`–`RN10`), Engine UCI Isolada & Game Review Determinístico

### Community 19 - "rate-limit.ts"
Cohesion: 0.25
Nodes (6): limiterFor(), createSlidingWindowLimiter(), sweep(), MUTATION_RATE_LIMIT, RateLimiter, RateLimitResult

### Community 20 - "board-workbench.tsx"
Cohesion: 0.12
Nodes (12): PieceColor, AudioSfxPort, BoardWorkbench(), handleLoadFenSubmit(), BoardWorkbenchProps, buildMovePairRows(), extractMoveNumberFromBeforeFen(), formatStatusBadge() (+4 more)

### Community 22 - "sign-up-form.tsx"
Cohesion: 0.14
Nodes (20): AccountFieldName, AccountView(), MemberCard(), ORDER, SignInForm(), ORDER, SignUpForm(), FormAlert() (+12 more)

### Community 23 - "JuicyButton"
Cohesion: 0.13
Nodes (21): DesignSystemToolbar(), ARROW_ROLES, ArrowPreviewSvg(), BOARD_THEMES, BUTTON_SIZES, BUTTON_VARIANTS, COLOR_TOKENS, ColorTokenItem (+13 more)

### Community 24 - "interactive-chessboard.tsx"
Cohesion: 0.11
Nodes (27): Square, BOARD_STYLE, buildArrowPathD(), buildSquareHighlightStyle(), DARK_NOTATION_STYLE, DARK_SQUARE_STYLE, describeSquare(), DROP_SQUARE_STYLE (+19 more)

### Community 25 - "auth.ts"
Cohesion: 0.17
Nodes (10): readSessionUser(), SessionUser, GET, handle(), POST, getAuth(), getAuthMemoryStore(), getSessionUser() (+2 more)

### Community 27 - "guest-session-bootstrap.tsx"
Cohesion: 0.07
Nodes (33): react, AppAuthClient, authClient, AprenderLayout(), AuthErrorLike, ensureGuestSession(), EnsureGuestSessionOptions, EnsureGuestSessionResult (+25 more)

### Community 28 - "progress-sync.ts"
Cohesion: 0.19
Nodes (10): isEmpty(), mergeTrailSnapshots(), ProgressSyncResult, sameSnapshot(), syncTrailProgress(), syncTrailProgressOnce(), TrailProgressPort, memoryPort() (+2 more)

### Community 29 - "api-http.ts"
Cohesion: 0.17
Nodes (21): allowedOrigin(), BodyRead, canonicalJson(), createMutationHandler(), createReadHandler(), defaultLimiters, errorResponse(), formatZodIssues() (+13 more)

### Community 30 - "devDependencies"
Cohesion: 0.11
Nodes (18): devDependencies, dependency-cruiser@^18.9.0, @electric-sql/pglite@^0.6.1, jsdom@^31.0.1, prettier@^3.10.1, tailwindcss@^4.3.5, @testing-library/react@^16.3.3, @testing-library/user-event@^14.6.13 (+10 more)

### Community 31 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, chess.js@^1.4.0, class-variance-authority@^0.7.1, clsx@^2.1.1, drizzle-orm@^0.45.4, next@^16.4.6, react@^19.3.1, react-chessboard@^5.12.4 (+9 more)

### Community 32 - "eslint"
Cohesion: 0.40
Nodes (4): eslint@^9.39.5, eslint-config-next@^16.4.6, eslint, eslint-config-next

### Community 33 - "drizzle-gamification-repository.ts"
Cohesion: 0.17
Nodes (19): DrizzleGamificationRepository, ProfileRow, profileToValues(), readOwnedItems(), readState(), rowToProfile(), byId(), lockUser() (+11 more)

### Community 34 - "lesson-player-root.tsx"
Cohesion: 0.15
Nodes (17): TRAIL_PROGRESS_STORAGE_KEY, getPracticeHref(), LessonPlayerRoot(), subscribeNever(), useIsLessonCompleted(), getTrailProgressPort(), resetTrailProgressPortForTests(), ACCOUNT_TRAIL (+9 more)

### Community 35 - "3. Escopo Completo da Fase 3"
Cohesion: 0.15
Nodes (12): 0. Pré-requisito Obrigatório de Git Antes de Iniciar a Fase 3, 2. Invariantes Arquiteturais Inegociáveis, 3. Escopo Completo da Fase 3, 4. Plano de PRs Graduais Recomendado (Todas contra `main`), 5. Gate Obrigatório de Verificação Antes de Cada PR, Bloco 1 — Domínio Puro de Gamificação (`src/contracts/` + `src/core/gamification/`) (PR 3.1), Bloco 2 — PostgreSQL 16 + Drizzle ORM & Repositórios Transacionais (PR 3.2), Bloco 3 — Better Auth (*Guest-First → Conta*) & APIs Protegidas (PR 3.3) (+4 more)

### Community 36 - "schema.ts"
Cohesion: 0.16
Nodes (13): accounts, gamificationEvents, inList(), leagueCohorts, sessions, userGamificationProfiles, userInventoryItems, userSkippedUnits (+5 more)

### Community 37 - "trail-catalog.arch.test.ts"
Cohesion: 0.16
Nodes (14): createLessonSession(), checkCatalog(), collectGroups(), collectJsonFiles(), CURRICULUM_ROOT, ExerciseEntry, ExerciseGroup, ExerciseIndex (+6 more)

### Community 38 - "lesson-player.test.tsx"
Cohesion: 0.15
Nodes (11): blunder, choice, choice2, createAudio(), createProgressPort(), guided, playMove, playUci() (+3 more)

### Community 39 - "chess/types.ts"
Cohesion: 0.11
Nodes (17): ALL_SQUARES, ApplyMoveFailure, ApplyMoveResult, ArrowRole, BoardPositionState, ChessMoveInput, GameStatus, LegalDestination (+9 more)

### Community 40 - "@tanstack/react-query"
Cohesion: 0.09
Nodes (25): @tanstack/react-query, GamificationHttpClient, GamificationHttpError, GamificationHttpResult, ProfileResponse, Api, createLessonGamificationPort(), invalidate() (+17 more)

### Community 41 - "create-auth.ts"
Cohesion: 0.17
Nodes (21): ANONYMOUS_SIGN_IN_RATE_LIMIT, assertDisplayName(), createAuth(), CreateAuthOptions, GUEST_NAME, GuestLinkedInput, GuestLinkKind, guestLinkKindFromPath() (+13 more)

### Community 42 - "league-engine.ts"
Cohesion: 0.14
Nodes (22): IsoWeekKeySchema, LEAGUE_TIERS, LeagueCohortView, LeagueStandingEntry, LeagueZone, assertValidInstant(), CohortMemberInput, DEMOTION_SLOTS (+14 more)

### Community 43 - "core/index.ts"
Cohesion: 0.11
Nodes (33): BOARD_THEME_IDS, ShopItem, assertValidNow(), computeRegeneratedHearts(), consumeHeart(), ConsumeHeartResult, DEFAULT_HEART_REFILL_COST_GEMS, HEART_REFILL_INTERVAL_MS (+25 more)

### Community 44 - "shop-view.tsx"
Cohesion: 0.09
Nodes (24): lucide-react@^1.85.0, lucide-react, BoardThemePreview(), CELLS, plural(), PurchaseDialog(), PurchaseDialogProps, describeShopError() (+16 more)

### Community 45 - "trail-view.tsx"
Cohesion: 0.09
Nodes (13): createProgressStore(), EMPTY_SNAPSHOT, FlatNode, isDone(), nodeColors(), SectionBlock(), SectionBlockProps, SINE_OFFSETS (+5 more)

### Community 46 - "use-cases/index.ts"
Cohesion: 0.11
Nodes (34): ClockPort, GamificationRepositoryPort, BoardThemeId, DEFAULT_BOARD_THEME, DEFAULT_LEAGUE_TIER, GamificationProfileSchema, LeagueStandingEntrySchema, MAX_HEARTS (+26 more)

### Community 47 - "react"
Cohesion: 0.22
Nodes (11): ConnectedHud(), SlotProps, toHudData(), useGamificationHudData(), useSessionInfo(), formatRefillWait(), GamificationHud(), GamificationHudComponentProps (+3 more)

### Community 48 - "shop-root.tsx"
Cohesion: 0.09
Nodes (20): @testing-library/user-event, gamificationApi, canRetryGuestBootstrap(), LeaguesRoot(), useNowMs(), ShopRoot(), onEquip(), onPurchase() (+12 more)

### Community 49 - "account/index.ts"
Cohesion: 0.27
Nodes (15): AccountSummary(), show(), Stat(), AccountSessionView, AccountSummary, AuthActionResult, AuthErrorInput, SignInInput (+7 more)

### Community 50 - "completeLesson"
Cohesion: 0.11
Nodes (22): createInMemoryRepositories(), ApiDeps, createTimezoneHandler(), COHORT_MAX_SIZE, getIsoWeekKey(), createDefaultProfile(), setup(), setup() (+14 more)

### Community 51 - "streak-engine.ts"
Cohesion: 0.15
Nodes (19): timezoneBody, DEFAULT_STREAK_TIMEZONE, applyDailyActivity(), assertValidNow(), DailyActivityResult, diffLocalDays(), EffectiveStreak, getEffectiveStreak() (+11 more)

### Community 52 - "drizzle-league-repository.ts"
Cohesion: 0.20
Nodes (13): DrizzleLeagueRepository, GUEST_DISPLAY_NAME, toDisplayName(), toRecord(), leagueMemberships, leagueXpEvents, users, LeagueTier (+5 more)

### Community 53 - "local-trail-progress-adapter.ts"
Cohesion: 0.16
Nodes (9): cloneSnapshot(), createLocalTrailProgressAdapter(), LocalTrailProgressAdapterOptions, resolveDefaultStorage(), StorageLike, createEmptyTrailProgress(), fakeStorage(), throwing (+1 more)

### Community 54 - "lesson-player.tsx"
Cohesion: 0.10
Nodes (16): AnswerPosition, LessonPlayerComponentProps, LessonGamificationPort, LessonGamificationResult, LessonHeartsState, LessonPlayerPorts, LessonPlayerProps, answer() (+8 more)

### Community 55 - "loja-page.test.tsx"
Cohesion: 0.14
Nodes (17): nextConfig, next, @testing-library/react, TrailRoot(), AprenderPage(), metadata, GamificationHudSlot(), ContaPage() (+9 more)

### Community 56 - "api-security.test.ts"
Cohesion: 0.14
Nodes (11): dynamic, handler, POST(), runtime, createCurrentLeagueHandler(), createPurchaseHandler(), ApiHandler, lessonBody (+3 more)

### Community 57 - "drizzle.config.ts"
Cohesion: 0.40
Nodes (4): command, OFFLINE_COMMANDS, drizzle-kit@^0.31.11, drizzle-kit

### Community 58 - "in-memory-gamification-repository.ts"
Cohesion: 0.23
Nodes (10): readTrail(), stateOf(), emptyTrail(), IN_MEMORY_DISPLAY_NAME, KeyedMutex, LedgerEntry, mergeTrail(), uniq() (+2 more)

### Community 59 - "leagues-view.tsx"
Cohesion: 0.21
Nodes (10): formatTimeRemaining(), LEAGUE_TIER_LABELS, LEAGUE_TIER_ORDER, LeaguesView(), LeaguesViewProps, Standings(), TIER_ICONS, TierHeader() (+2 more)

### Community 60 - "lesson-complete-screen.tsx"
Cohesion: 0.20
Nodes (14): 1. Contexto Atual do Repositório (Pós-Fase 2 — 244/244 Testes Verdes), Pontos de extensão já preparados na Fase 2, Skills ativas nesta fase (conforme `AGENTS.md`), LessonSessionMode, LessonSummary, dayLabel(), LessonCompleteScreen(), LessonCompleteScreenProps (+6 more)

### Community 61 - "trail-schema.test.ts"
Cohesion: 0.27
Nodes (6): EloRangeSchema, validateTrailCatalog(), makeLesson(), makeSection(), Mutable, section2()

### Community 62 - "gamification-http-client.ts"
Cohesion: 0.07
Nodes (19): CallInit, createGamificationHttpClient(), call(), query(), EquipResponse, EquipResponseSchema, ErrorBodySchema, GamificationHttpClientOptions (+11 more)

### Community 64 - "api-handlers.ts"
Cohesion: 0.14
Nodes (13): dynamic, handler, POST(), runtime, completeLessonBody, createMigrateGuestHandler(), equipBody, keyOnly (+5 more)

### Community 65 - "board-theme-sync.tsx"
Cohesion: 0.09
Nodes (25): applyBoardTheme(), BoardThemeSync(), clearBoardThemeCache(), selectHasSession(), selectNoSessionSettled(), writeThemeCache(), fredoka, jetbrainsMono (+17 more)

### Community 66 - "complete/route.ts"
Cohesion: 0.33
Nodes (6): dynamic, handler, POST(), runtime, createCompleteLessonHandler(), routes()

### Community 67 - "container.ts"
Cohesion: 0.29
Nodes (8): systemClock, AppServices, getAppServices(), getMemoryRepositories(), MEMORY_KEY, MemoryRepos, onGuestLinked(), getDatabase()

### Community 68 - "preset-positions.ts"
Cohesion: 0.17
Nodes (10): DEFAULT_START_FEN, BoardArrow, BoardOrientation, SquareHighlight, INITIAL_PRESET_POSITION, mateF7Exercise, PresetPosition, PresetPositionId (+2 more)

### Community 69 - "LessonPlayer"
Cohesion: 0.14
Nodes (10): getLessonProgress(), ChoiceList(), defaultIdempotencyKey(), ExitDialog(), LessonPlayer(), handleRefill(), reportCompletion(), retryRewards() (+2 more)

### Community 70 - "api-deps.ts"
Cohesion: 0.16
Nodes (13): dynamic, handler, POST(), runtime, dynamic, GET(), handler, runtime (+5 more)

### Community 71 - "lesson-session.test.ts"
Cohesion: 0.27
Nodes (11): continueLesson(), getCurrentCard(), getLessonSummary(), handleContinue(), blunder(), choice(), deepFreeze(), make() (+3 more)

### Community 72 - "curriculum/trail-progress.ts"
Cohesion: 0.19
Nodes (9): LessonNodeStatus, SectionDefinition, computeLessonStatuses(), FlatLesson, flattenLessons(), TrailViewProps, lesson(), sections (+1 more)

### Community 73 - "auth.ts"
Cohesion: 0.26
Nodes (8): ClientIpOptions, AuthConfigError, AuthEnv, csv(), isIpOrCidr(), MEMORY_STORE_KEY, readAuthEnv(), readIpEnv()

### Community 74 - "repository-contract.ts"
Cohesion: 0.16
Nodes (8): InMemoryRepositories, TrailProgressRepositoryPort, LeagueRepositoryPort, defaultsProfile(), emptyTrail(), gainEvent(), RepositoryContractSubject, runRepositoryContract()

### Community 76 - "equip/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, handler, POST(), runtime, createEquipHandler()

### Community 77 - "vitest"
Cohesion: 0.13
Nodes (9): vitest, BIN, CONFIG, PROIBIDOS, REPO, Violation, css, lum() (+1 more)

### Community 78 - "AGENTS.md — AzureChess"
Cohesion: 0.05
Nodes (36): AGENTS.md — AzureChess, Arquitetura (Núcleo Hexagonal + Fatias Verticais), Comandos, graphify, Nunca, Referências Externas, Skills por Fase, This is NOT the Next.js you know (+28 more)

### Community 79 - "guest-to-account.e2e.test.ts"
Cohesion: 0.25
Nodes (9): drizzle-orm, completeLesson(), cookieOf(), firstLessons(), holder, request(), Routes, signInAnonymous() (+1 more)

### Community 80 - "3. Escopo Completo da Fase 2"
Cohesion: 0.20
Nodes (9): 1. Pré-requisitos & Contexto Atual do Repositório, 2. Invariantes Arquiteturais Inegociáveis, 3. Escopo Completo da Fase 2, 4. Plano de PRs Graduais Recomendado (5 PRs Pequenas), 5. Gate Obrigatório de Verificação Antes de Cada PR, Bloco 2 — Currículo Real das Seções 1 e 2 (`0–800 Elo`) Validado por `FF-03` (PR 2.3), Bloco 3 — Feature `lesson-player` (`src/features/lesson-player/`) (PR 2.4), Bloco 4 — Feature `trail` ("Snake Path") & Navegação Global (PR 2.5) (+1 more)

### Community 81 - "timezone-selector.tsx"
Cohesion: 0.33
Nodes (7): errorMessage(), TimezoneSelector(), save(), TimezoneSelectorProps, buildTimezoneOptions(), TIMEZONE_LOCKED_MESSAGE, TIMEZONE_OPTIONS

### Community 82 - "auth-schema.test.ts"
Cohesion: 0.29
Nodes (4): better-auth@^1.7.29, better-auth, MIN_PASSWORD_LENGTH, options

### Community 83 - "profile/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, GET(), handler, runtime, createProfileHandler()

### Community 84 - "shop/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, GET(), handler, runtime, createShopHandler()

### Community 85 - "ff01-infra-imports.arch.test.ts"
Cohesion: 0.29
Nodes (4): config, require, Rule, rule

### Community 86 - "2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`)"
Cohesion: 0.50
Nodes (3): 1. Domínio Puro (`src/core/chess/` — `chess.js@^1.4.0`, `BSD-2-Clause`), 2. Tabuleiro Interativo (`src/shared/board/` — `react-chessboard@^5.12.4`, `MIT`), Chess Core & Board (`chess.js` + `react-chessboard`)

### Community 87 - "requestHint"
Cohesion: 0.50
Nodes (4): 1.2 Máquina de Estados da Sessão de Lição (`src/core/curriculum/lesson-session.ts`), 1.3 Motor da Trilha Linear & Placement Test (`src/core/curriculum/trail-progress.ts`), Bloco 1 — Contratos & Domínio Puro do Motor de Lições e Trilha (PR 2.2), requestHint()

### Community 88 - "mistake/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, handler, POST(), runtime, createMistakeHandler()

## Knowledge Gaps
- **2 isolated node(s):** `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 591 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `complete-lesson.ts`, `vitest`, `createWebAudioSfxAdapter`, `account-root.tsx`, `contracts/index.ts`, `board-preferences-context.tsx`, `package.json`, `auth-flow.test.ts`, `fs-curriculum-repository.ts`, `board-workbench.tsx`, `JuicyButton`, `auth.ts`, `guest-session-bootstrap.tsx`, `progress-sync.ts`, `devDependencies`, `lesson-player-root.tsx`, `trail-catalog.arch.test.ts`, `lesson-player.test.tsx`, `chess/types.ts`, `@tanstack/react-query`, `league-engine.ts`, `core/index.ts`, `trail-view.tsx`, `use-cases/index.ts`, `react`, `shop-root.tsx`, `completeLesson`, `streak-engine.ts`, `local-trail-progress-adapter.ts`, `lesson-player.tsx`, `loja-page.test.tsx`, `api-security.test.ts`, `leagues-view.tsx`, `trail-schema.test.ts`, `gamification-http-client.ts`, `board-theme-sync.tsx`, `container.ts`, `preset-positions.ts`, `lesson-session.test.ts`, `curriculum/trail-progress.ts`, `repository-contract.ts`, `guest-to-account.e2e.test.ts`, `auth-schema.test.ts`, `ff01-infra-imports.arch.test.ts`?**
  _High betweenness centrality (0.195) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `completeLesson()` (e.g. with `.nowMs()` and `.getSnapshot()`) actually correct?**
  _`completeLesson()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Maia Chess (Modelos Neurais Humanizados)`, `Backend (Node.js/FastAPI) com PostgreSQL e Redis` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AzureChess` be split into smaller, more focused modules?**
  _Cohesion score 0.08880666049953746 - nodes in this community are weakly interconnected._
- **Why does `react` connect `guest-session-bootstrap.tsx` to `createWebAudioSfxAdapter`, `account-root.tsx`, `board-preferences-context.tsx`, `package.json`, `board-workbench.tsx`, `sign-up-form.tsx`, `JuicyButton`, `interactive-chessboard.tsx`, `dependencies`, `lesson-player-root.tsx`, `lesson-player.test.tsx`, `@tanstack/react-query`, `shop-view.tsx`, `trail-view.tsx`, `react`, `shop-root.tsx`, `account/index.ts`, `lesson-player.tsx`, `loja-page.test.tsx`, `leagues-view.tsx`, `lesson-complete-screen.tsx`, `board-theme-sync.tsx`, `timezone-selector.tsx`?**
  _High betweenness centrality (0.096) - this node is a cross-community bridge._
- **Should `vitest` be split into smaller, more focused modules?**
  _Cohesion score 0.09102564102564102 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `contracts/index.ts` to `api-handlers.ts`, `board-preferences-context.tsx`, `package.json`, `use-cases/index.ts`, `streak-engine.ts`, `drizzle-league-repository.ts`, `api-http.ts`, `gamification-http-client.ts`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
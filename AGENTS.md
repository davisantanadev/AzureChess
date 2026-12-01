# AGENTS.md — AzureChess

Instruções canônicas para agentes de engenharia no repositório **AzureChess** ("Duolingo de Xadrez", 0–2000+ Elo, PT-BR).

## Arquitetura (Núcleo Hexagonal + Fatias Verticais)

| Camada | Papel e Fronteiras (`FF-01` / `FF-02`) |
| --- | --- |
| `src/core/` | Domínio puro TS (`chess`, `curriculum`, `srs`, `gamification`). Zero React, Next, DOM, ORM, `Date.now()` ou `Math.random()`. |
| `src/contracts/` | Schemas Zod e portas/interfaces (`EnginePort`, `BotPort`, `AudioSfxPort`, `ClockPort`, repositórios). |
| `src/shared/` | Primitivos de UI (`design-system`) e `board` (`react-chessboard` MIT + setas SVG). Sem imports de `features/`, `adapters/` ou `app/`. |
| `src/adapters/` | Implementações de portas (`audio-sfx`, `engine-stockfish`, `engine-maia2`, `db-drizzle-postgres`). |
| `src/features/` | Fatias verticais isoladas de UI. Proibido import cruzado entre `features/*` e import direto de `adapters/`. |
| `src/app/` | Rotas finas Next.js App Router e *Composition Root* (injeta adapters nas features). |

## Comandos

| Tarefa | Comando |
| --- | --- |
| Build de produção | `npm run build` |
| Suíte completa de testes | `npm test` |
| Teste unitário/componente isolado | `npx vitest run <file>` |
| Fitness functions de arquitetura (`FF-01`/`FF-03`/`FF-04`) | `npm run test:arch` |
| Verificação de tipos global | `npm run typecheck` |
| Verificação de tipos pura sem DOM (`FF-02`) | `npm run typecheck:core` |
| Lint (ESLint) | `npm run lint` |
| Verificação de formatação (Prettier) | `npm run format:check` |

## Referências Externas

| Necessidade | Documento |
| --- | --- |
| Visão de produto, 5 fases e regras `RN01`–`RN12` | [PRODUCT.md](PRODUCT.md) |
| Tokens Light/Dark, tipografia, botão 3D e daltonismo | [DESIGN.md](DESIGN.md) |
| Decisão Web PWA + Core Hexagonal | [ADR-001](docs/adr/ADR-001-arquitetura-web-pwa-core-hexagonal.md) |
| Política MIT/BSD/CC0 e isolamento UCI GPLv3 | [ADR-002](docs/adr/ADR-002-licenciamento-mit-cc0-isolamento-uci.md) |

## Skills por Fase

Carregue apenas as skills da fase ativa (além das skills locais `.agents/skills/chess-core-board/` e `.agents/skills/chess-engine-uci-review/`):

- **Fase 1 (Core & Tabuleiro):** `nextjs-app-router-architecture`, `typescript-strict-architecture`, `tailwind-v4`, `vitest`
- **Fase 2 (Lições & UI Juicy):** `shadcn`, `accessibility`, `motion`
- **Fase 3 (Gamificação, Auth & Banco):** `drizzle-orm-postgres`, `better-auth-best-practices`, `tanstack-query-architecture`
- **Fase 4 (Engine, Bots & Game Review):** `llm-structured-outputs`, `playwright-cli`
- **Fase 5 (SRS & 2000+ Elo):** reutiliza `drizzle-orm-postgres`, `typescript-strict-architecture`, `vitest`

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Nunca

- Nunca instale ou importe bibliotecas GPL/AGPL no app (`@lichess-org/chessground`, `chessops`, `maia-chess` v1, `maia3`).
- Nunca faça bundle de `stockfish*.wasm`; mantenha-o isolado em `public/engines/` atrás de Web Worker UCI (`ADR-002`).
- Nunca importe React, DOM, Next.js, Drizzle ou `adapters/` dentro de `src/core/`, nem crie imports cruzados entre `src/features/*`.
- Nunca chame `Date.now()` ou `Math.random()` diretamente no domínio; injete `ClockPort` ou gerador determinístico.
- Nunca altere testes existentes para forçar aprovação, nem use `.skip` ou `.only`.
- Nunca troque de branch, faça `git push` ou comite segredos/artefatos de `.superpowers/`.

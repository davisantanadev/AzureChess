# AzureChess — Regras de Orquestração e Arquitetura para o Kiro

Este repositório segue arquitetura **Núcleo Hexagonal + Fatias Verticais** em Next.js PWA (`pt-BR`), ensinando xadrez de 0 a 2000+ Elo.

## Documentação Canônica (leia antes de alterar código)

- [AGENTS.md](../../AGENTS.md) — fronteiras, comandos e proibições absolutas.
- [PRODUCT.md](../../PRODUCT.md) — visão do produto, Guilda de Lápis-Lazúli, fases e regras `RN01`–`RN12`.
- [DESIGN.md](../../DESIGN.md) — tokens Light/Dark, tipografia, botão 3D e acessibilidade/daltonismo.
- [ADR-001](../../docs/adr/ADR-001-arquitetura-web-pwa-core-hexagonal.md) — Web PWA + Core Hexagonal.
- [ADR-002](../../docs/adr/ADR-002-licenciamento-mit-cc0-isolamento-uci.md) — política comercial `MIT` / `BSD-2-Clause` / `CC0-1.0` / `Apache-2.0` / `Unlicense` e isolamento GPLv3 do Stockfish via UCI.
- Skills locais: `.agents/skills/chess-core-board/SKILL.md` e `.agents/skills/chess-engine-uci-review/SKILL.md`.

## Protocolo Obrigatório do Graphify

- Quando `graphify-out/graph.json` existir, execute `graphify query "<pergunta>" --budget 600` (ou `graphify path "<A>" "<B>"` / `graphify explain "<conceito>"` / `graphify section "<título>"`) **antes** de rodar grep ou abrir arquivos-fonte grandes.
- Leia arquivos brutos apenas nos trechos e linhas que o grafo ou uma leitura anterior já localizaram.
- Ao concluir alterações de código, execute `graphify update .` (AST local, sem custo de API) para manter o grafo atualizado.
- Não trate diffs grandes em `graphify-out/graph.json` como ruído.

## Invariantes Arquiteturais e de Licenciamento (`FF-01`–`FF-04`)

- **Núcleo puro (`src/core/` e `src/contracts/`):** 100% TypeScript puro (`tsconfig.core.json`, `lib: ["ES2023"]`, `types: []`). Proibido importar React, Next.js, DOM (`AbortSignal`, `window`, `document`), `Worker`, Drizzle, Better Auth ou `adapters/`.
- **Determinismo (`FF-02`):** nunca chame `Date.now()`, `performance.now()`, `new Date()` sem argumentos ou `Math.random()` em `src/core/`; injete `ClockPort` ou gerador determinístico.
- **Fatias isoladas (`src/features/*`):** proibido import cruzado entre features e proibido importar `src/adapters/*` diretamente. As portas entram por injeção a partir do *Composition Root* em `src/app/`.
- **Isolamento GPLv3/AGPLv3 (`ADR-002` + `FF-04`):**
  - Nunca instale ou importe `@lichess-org/chessground`, `chessops`, `@lichess-org/chessops`, `maia-chess` (v1) ou `maia3`.
  - Nunca importe nem faça bundle de `stockfish` ou arquivos `.wasm` dentro de `src/` ou chunks do Next.js.
  - Artefatos do Stockfish (`stockfish-19-lite-single.js`, `.wasm`, worker loader e `LICENSE-GPL-3.0.txt`) ficam **exclusivamente** em `public/engines/` e comunicam apenas strings UCI via `new Worker('/engines/...')` atrás de `EnginePort`.
  - Bots usam exclusivamente `CSSLab/maia2` (`MIT` via `onnxruntime-web`) e/ou seleção calibrada por Elo sobre `EnginePort` no domínio puro.
- **Idioma e UI:** toda interface, mensagens de erro, acessibilidade e feedback devem estar em **Português do Brasil (`pt-BR`)**.
- **Testes e Git:** nunca altere testes existentes para forçar aprovação, nunca use `.skip`/`.only`, e nunca faça `git push`, troca de branch ou commit de `.superpowers/` sem autorização explícita.

## Gate Obrigatório Antes de Concluir/Abrir PR

```bash
npm run format:check
npm run lint
npm run typecheck
npm run typecheck:core
npm run test:arch
npm test
npm run build
graphify update .
```
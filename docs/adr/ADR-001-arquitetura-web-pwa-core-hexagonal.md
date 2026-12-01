# ADR-001: Arquitetura Web PWA Monólito Modular com Núcleo Hexagonal Isolado

- **Data:** 2026-12-01
- **Status:** Aceita
- **Decisores:** Davi Santana, Equipe de Arquitetura AzureChess

## Contexto

O **AzureChess** precisa entregar uma experiência interativa de xadrez responsiva (`100dvh`, zero reflow, áudio de baixa latência) em Web Desktop, Mobile PWA e eventual distribuição na Microsoft Store via pacote MSIX `edgePWA`, além de suportar onboarding *guest-first* e mecânicas competitivas seguras contra fraude no cliente (XP, Corações, Ofensiva, Gemas e Ligas Semanais).

Ao mesmo tempo, as regras FIDE, a validação curricular, o agendador de repetição espaçada (`ts-fsrs`) e a gamificação não podem ficar acoplados a frameworks de UI ou ao DOM, garantindo testes unitários ultrarrápidos e eventual reutilização futura.

## Decisão

Adotar um **Monólito Modular em Next.js (App Router) + TypeScript strict + Tailwind CSS v4 + Drizzle ORM / PostgreSQL 16 + Better Auth (sessão anônima para conta)**, configurado como **Web PWA standalone** (`public/manifest.webmanifest`), estruturado em **6 camadas hexagonais estritas**:

1. `src/core/`: domínio puro em TypeScript (`chess`, `curriculum`, `srs`, `gamification`), sem qualquer import de `react`, `next`, DOM (`window`/`document`), ORM ou chamadas diretas a `Date.now()`/`Math.random()` (exige `ClockPort`).
2. `src/contracts/`: schemas Zod e definições de portas (`EnginePort`, `BotPort`, `AudioSfxPort`, `ClockPort`, repositórios).
3. `src/shared/`: design system `"Azure Royal & Tactical"` e adaptador de tabuleiro (`react-chessboard` + overlay SVG). Proibido importar `features/`, `adapters/` ou `app/`.
4. `src/adapters/`: implementações concretas das portas externas (Web Audio API, Web Worker UCI do Stockfish, Maia-2 e persistência Drizzle/PostgreSQL).
5. `src/features/`: fatias verticais isoladas de interface. Proibido import cruzado entre `features/*` e proibido importar `src/adapters/` diretamente.
6. `src/app/`: rotas finas do Next.js e *Composition Root* responsável por instanciar adaptadores e injetá-los nas features.

### Governança Automatizada (*Fitness Functions*)

- **FF-01 (`dependency-cruiser`):** bloqueia violações de fronteira entre camadas, imports cruzados em `features/*` e ciclos.
- **FF-02 (`tsconfig.core.json`):** compila `src/core/**` e `src/contracts/**` com `"lib": ["ES2023"]` sem `"DOM"`.
- **FF-03 (`curriculum-integrity.arch.test.ts`):** valida em CI todos os JSONs curriculares com Zod + `chess.js`.
- **FF-04 (`bundle-budget` & PWA):** garante `manifest.webmanifest` standalone e ausência de engines WASM/ONNX no bundle JS principal.
- **FF-05 (`test-guard`):** proíbe `.only` e `.skip` em testes versionados.

## Alternativas Descartadas

1. **Vite SPA 100% estática + Supabase BaaS (Edge Functions Deno / PL/pgSQL):** exigiria manter lógica crítica de transações de XP, Gemas e Ligas em runtime Deno/SQL separado do código TypeScript principal do app.
2. **Monorepo Turborepo (Next.js Web + Expo React Native) desde o Dia 1:** dobraria a camada de UI, roteamento e distribuição antes de validar o MVP pedagógico, além de exigir portar tabuleiro e execução WASM para React Native.
3. **Redis dedicado para Ligas Semanais no MVP:** adicionaria mais um serviço operacional na largada; coortes de 30 jogadores são atendidas com folga por índices compostos no PostgreSQL.

## Consequências

- **Positivas:** camada de domínio 100% determinística e testável em milissegundos; proteção transacional server-side (`db.transaction`) para economia virtual; caminho direto para PWA instalável e MSIX `edgePWA`; fronteiras auditadas automaticamente no CI.
- **Negativas / Trade-offs:** exige disciplina de injeção de dependências no *Composition Root* (`src/app/`) e manutenção das regras do `.dependency-cruiser.cjs` e `tsconfig.core.json`.

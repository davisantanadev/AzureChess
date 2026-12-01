# Dossiê Mestre de Engenharia — AzureChess ("Duolingo de Xadrez")

Este documento consolida as medidas iniciais do **Protocolo de Desenvolvimento Agêntico** (`desenvolvimento-agentico` + `curso-vibecoding` + `brainstorming`), a **Engenharia Reversa com REA (`reverse-engineer-anything`)** sobre o aplicativo Duolingo instalado no Windows 11, e o trabalho conjunto dos 5 agentes especialistas (`vc-pesquisador`, `vc-arquiteto`, `vc-especificador`, `vc-designer-ui` e `vc-seletor-skills`).

> [!IMPORTANT]
> **Portão de Governança Agêntica Respeitado:** Nenhum código de produto ou dependência foi adicionado em [d:/AzureChess](file:///d:/AzureChess) antes da sua aprovação de escopo e arquitetura (`ADR-001`). O repositório local está conectado e sincronizado na branch `main` de `https://github.com/davisantanadev/AzureChess.git`.

---

## 1. Achados de Engenharia Reversa no Duolingo Instalado (`REA`)

### Ledger de Evidências (Rastreabilidade `reverse-engineer-anything`)

| Escopo Analisado | Artefato / Alvo | Fonte / Evidence ID | Confiança & Autoridade |
| :--- | :--- | :--- | :--- |
| Pacote Windows 11 instalado | `D5EA27B7.Duolingo-LearnLanguagesforFree_1.178.3.0` | `AppxManifest.xml` / `AppxBlockMap.xml` + `Manifest Resources\jneocipojkkahfcibhjaiilegofacenn` | `observed` / `shipped-artifact` |
| App Web / Shell Principal | `https://www.duolingo.com/` via `msedge.exe` | `ev_8d4b02177c83a0e96041cf0ab5153122f971181bb01aa6f396a61870fbc12695` | `observed` / `controlled-replay` |
| Manifesto PWA Standalone | `https://www.duolingo.com/manifest.json` | `ev_f16113b993f720158be36eb377ce5da4864df73a9ed40dfc64d6f0e1e1d24a72` | `observed` / `controlled-replay` |
| Rota dedicada **Duolingo Chess** | `https://www.duolingo.com/chess` | `ev_aefe1340482d7c6f3465512fd273d6023eccd5bba09e06cd758a829a6a12426b` | `observed` / `controlled-replay` |
| Inventário de Chunks JS/CSS | `854-4a6a0546.js`, `4779-c36ad395.css`, `app-8b87ccc1.css`, `features-91ec4487.js` | `ev_be75eb16760f12b332e5b2e08c903baf7d0195fe3443e1549ce196efd714f319` | `observed` / `shipped-artifact` (inventário parcial Windows) |

### Descobertas Técnicas que Impactam Diretamente o AzureChess
1. **Arquitetura Desktop Oficial = Standalone PWA (`microsoft.store.edgePWA`):** O Duolingo da Microsoft Store (`ProcessorArchitecture="neutral"`) não usa binário C++/WinUI nem Electron; ele empacota `https://duolingo.com/` via MSIX sobre o runtime do Edge (`--display-mode=standalone --windows-store-app`). Isso valida **Web PWA como base unificada** para Web, Mobile PWA e Windows Store MSIX.
2. **Anatomia Real do Duolingo Chess (`/chess` — chunk `854-4a6a0546.js`):**
   - **Onboarding *Guest-First*:** Fluxo `/register/CHESS_CH` e flag experimental `chess_web_daily_puzzle_logged_out` (em `/2023-05-23/config`) permitem experimentar puzzles/lições antes de exigir cadastro pesado.
   - **Bot Humanizado Adaptativo:** O tutor/bot *Oscar* é explicitamente posicionado como *"trained on real matches, so he plays just like the real thing... with Elo that adapts to your skill level"*, validando o uso do **Maia-2** em vez de Stockfish raso.
3. **Física Real do Botão 3D Tátil Sem Reflow (`4779-c36ad395.css` + módulo `39368`):**
   - O Duolingo **não** anima `border-bottom-width` na caixa de fluxo (o que causaria *layout shift*). Ele desenha o lábio 3D num pseudo-elemento `::before` com `box-shadow: 0 var(--__internal__lip-width, 4px) 0` e, no estado ativo (`:active` ou prop `fakeActive` acionada por `onTouchStart` / atalho de teclado), aplica `transform: translateY(4px) translateZ(0)` na GPU e remove `box-shadow: none`.
4. **Sistema de Tokens `:root` e Feature Detection (`features-91ec4487.js`):**
   - Centenas de variáveis RGB semânticas no `<html data-duo-theme="light|dark">`, separando cores de superfície dark (`#131F24` / `#202F36` — nunca `#000` puro), paletas por seção da trilha (`rookie`, `explorer`, `traveler`, `trailblazer`, `adventurer`, `champion`) e estados da ofensiva (`extended`, `frozen`, `streak-society`).
   - Detecção ativa de `1dvh`/`1svh`, `aspect-ratio`, `Container Queries`, `ServiceWorker` e `PushManager`.

---

## 2. Auditoria Crítica de Licenças e Motores (`vc-pesquisador`)

> [!CAUTION]
> **Armadilhas de Licença Copyleft Detectadas Antes de Codar:** A especificação original sugere `chessground` (linha 139) e `Maia Chess` (linha 115), além de prever um **Plano Premium comercial** (linha 15). Veja o que a auditoria jurídica/técnica encontrou nos pacotes atuais:

| Componente | Opção Analisada | Versão | Licença | Veredito p/ App Comercial | Escolha Recomendada |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tabuleiro UI** | `@lichess-org/chessground` | `10.5.0` | `GPL-3.0-or-later` | ❌ Contamina todo o bundle frontend | **`react-chessboard@5.12.4` (`MIT`)** (ou `cm-chessboard@8.15.8` `MIT`) |
| **Regras / PGN / FEN** | `chess.js` | `1.4.0` | `BSD-2-Clause` | ✅ Livre comercialmente (evitar `chessops` GPLv3) | **`chess.js@1.4.0` (`BSD-2-Clause`)** |
| **Engine Analítica** | `stockfish` (`nmrugg/stockfish.js`) | `19.0.1` | `GPL-3.0` | ⚠️ Permitido **somente isolado** como binário separado em `/public/engines/` via protocolo aberto UCI | **`stockfish-19-lite-single.wasm` (~1.7 MB)** em Web Worker isolado (sem bundlar no app e sem exigir `COOP/COEP`) |
| **Bots Humanos (<1800)** | `maia-chess` (v1) / **`maia2`** / `maia3` | `0.11.0` | v1=`GPLv3` / **v2=`MIT`** / v3=`AGPLv3` | ❌ `Maia-3` é `AGPL-3.0` (viral até na nuvem!). ✅ **`Maia-2` é `MIT`** (código + pesos!) | **`CSSLab/maia2` (`MIT`)** (via endpoint leve ou `.onnx` quantizado em `onnxruntime-web` `MIT`) |
| **Repetição Espaçada** | `ts-fsrs` | `5.4.2` / `6.0.1` | `MIT` | ✅ Livre comercialmente | **`ts-fsrs` (`MIT`)** |
| **Puzzles & Aberturas** | Lichess Open DB (`puzzle.csv.zst` + `chess-openings`) | Contínuo | `CC0-1.0` | ✅ Domínio Público (uso comercial 100% livre) | **Curadoria automatizada sobre base Lichess `CC0-1.0`** |

---

## 3. Comparativo Arquitetural para `ADR-001` (`vc-arquiteto` × `curso-vibecoding`)

Cruzando o parecer do `vc-arquiteto` com o padrão base do seu método (`curso-vibecoding`), temos **3 opções claras** para você decidir:

| Critério | **Opção 1: Next.js App Router Monólito Modular + Local Cache** *(Padrão `curso-vibecoding`)* | **Opção 2: Vite SPA/PWA Local-First + Supabase BaaS** *(Recomendação `vc-arquiteto`)* | **Opção 3: Monorepo Turborepo (Next Web + Expo Mobile Nativo)** *(Dia 1)* |
| :--- | :--- | :--- | :--- |
| **Stack Principal** | Next.js + TS + Tailwind v4 + `shadcn/ui` + Drizzle + PostgreSQL (Docker local / Supabase prod) + Better Auth (c/ sessão anônima) + `Dexie` local | Vite + React + TS + TanStack Router/Query + `Dexie` IndexedDB + Supabase (Postgres + Auth + Edge Functions) | Turborepo + Next.js + Expo RN + pacotes compartilhados |
| **Aderência ao seu método** | **100% aderente** ao `curso-vibecoding` (`src/domains`, `src/contracts`, `src/infrastructure`, Drizzle, Docker Compose, GitHub Actions) | Alta aderência a `desenvolvimento-agentico` (Hexagonal + Fatias Verticais), mas troca Next/Drizzle/Docker por Vite/Supabase RPC | Alta complexidade inicial; dobra a camada de UI desde o Dia 1 |
| **Modo Offline & Guest** | Suportado nas rotas client-side da trilha/tabuleiro + plugin *anonymous* do Better Auth | Nativo 100% estático com `vite-plugin-pwa` (Workbox) + Sync Outbox | Nativo com `expo-sqlite`, mas exige portar tabuleiro e WASM para RN |
| **Segurança Anti-Fraude (XP/Gemas/Ligas)** | **Forte e simples:** Route Handlers / Services em TS puro no mesmo repo validam sessões e rodam `db.transaction` no Drizzle | Exige escrever e manter Edge Functions Deno ou funções PL/pgSQL separadas | Igual à Opção 1, porém com dois clientes para manter |
| **Prazo p/ MVP Jogável** | **Curto (2–3 semanas)** | **Curto (2–3 semanas)** | **Longo (8–12 semanas)** |

> [!TIP]
> **Síntese Recomendada (Melhor dos Dois Mundos):** Adotar a **Opção 1 com Core Hexagonal Isolado (`Next.js + TS + Tailwind v4 + shadcn + Drizzle/PostgreSQL + Better Auth Anonymous`)**, mantendo `src/core/` (ou `src/domains/*/core`) **100% livre de Next.js, React e DOM** (protegido por *Fitness Function*) e usando PostgreSQL indexado para as coortes de 30 jogadores das Ligas Semanais (dispensando Redis no MVP). Se você preferir SPA pura sem servidor Node (hospedagem 100% estática + Supabase direto), a **Opção 2** está pronta.

### Arquitetura Interna de Módulos & Fitness Functions ("Trilhos antes do Trem")

```mermaid
flowchart TD
    subgraph APP["Camada App / Rotas Finas (Next.js App Router ou Vite Shell + PWA Manifest)"]
    end

    subgraph FEATURES["Fatias Verticais de UI (Isoladas — Zero import cruzado)"]
        F1["trail (Snake Path)"]
        F2["lesson-player (Cards Interativos)"]
        F3["bots & game-review"]
        F4["sandbox (Editor FEN + MultiPV)"]
        F5["review-vault (SRS)"]
        F6["gamification & shop"]
        F7["leagues (Coortes de 30)"]
    end

    subgraph SHARED["Shared UI Pura"]
        SB["chessboard-adapter (react-chessboard MIT + SVG Arrows)"]
        DS["design-system (Juicy 3D Buttons, Tokens Azure)"]
    end

    subgraph CORE["Domínio Puro TS (Zero React / Zero DOM / Zero ORM)"]
        C1["chess (chess.js wrapper, MoveClassifier, Tática)"]
        C2["curriculum (LessonSession State, Evaluators Strategy)"]
        C3["srs (ts-fsrs Scheduler + ClockPort)"]
        C4["gamification (Hearts, Streaks TZ, Gems, Leagues)"]
        PORTS["contracts / ports (EnginePort, BotPort, Repositories, ClockPort)"]
    end

    subgraph INFRA["Infraestrutura & Adapters"]
        I1["engine-stockfish (Web Worker UCI isolado)"]
        I2["engine-maia2 (Maia-2 MIT Server/Worker + Heurísticas)"]
        I3["db-drizzle-postgres (Transações XP/Gemas/Progresso)"]
        I4["audio-web (Web Audio API Sprite)"]
    end

    APP --> FEATURES & INFRA
    FEATURES --> SHARED & CORE
    INFRA -. implementa .-> PORTS
    C1 & C2 & C3 & C4 --> PORTS
```

**5 Fitness Functions automáticas no GitHub Actions antes da 1ª feature:**
1. **FF-01 (`dependency-cruiser`):** Bloqueia imports de React/DOM/Next/Drizzle em `core`, bloqueia imports cruzados entre `features/*` e ciclos.
2. **FF-02 (`tsconfig.core.json` sem `"DOM"`):** Compilador TS proíbe `window`, `document`, `Date.now()` direto (exige `ClockPort`) no domínio.
3. **FF-03 (`curriculum-integrity.arch.test.ts`):** Valida em CI todos os JSONs de exercícios com Zod + `chess.js` (FEN legal, `solution_uci` legal, setas válidas, IDs únicos).
4. **FF-04 (`bundle-budget`):** Garante Stockfish/ONNX fora do bundle principal e `manifest.webmanifest` válido (`display: standalone`).
5. **FF-05 (`test-guard`):** Proíbe `.only`/`.skip` e alerta alterações em testes existentes sem aprovação humana.

---

## 4. Curadoria Enxuta de Skills & Time de Agentes (`vc-seletor-skills`)

Entre **493 `SKILL.md`** instaladas na máquina, selecionamos **exatamente 12 skills de domínio** (fatiadas por fase para nunca carregar mais de 4 por vez) + **2 de processo fixas**:

- **Processo & Contexto Vivo (Sempre ativas):** `curso-vibecoding` + `desenvolvimento-agentico` + **`graphify`** *(grafo de conhecimento persistente `graphify-out/` consultado via `graphify query` / `path` / `explain` antes de explorar arquivos e atualizado via `graphify hook install` a cada commit; + `agents-md` e `adr-technical-documentation` na fundação)*.
- **Fase 1 (Core & Tabuleiro):** `nextjs-app-router-architecture` *(ou `vite` se escolher Opção 2)*, `typescript-strict-architecture`, `tailwind-v4`, `vitest`.
- **Fase 2 (Motor de Lições & UI Juicy):** `shadcn`, `accessibility`, `motion`.
- **Fase 3 (Gamificação, Auth & Banco):** `drizzle-orm-postgres`, `better-auth-best-practices`, `tanstack-query-architecture`.
- **Fase 4 (Engine, Bots & Game Review):** `llm-structured-outputs`, `playwright-cli`.
- **Fase 5 (SRS & 2000+ Elo):** Reúso de `drizzle-orm-postgres` + `typescript-strict-architecture` + `vitest` (zero inflação).
- **Pré-Lançamento / Go-Live (isoladas até o fim):** `checklist-site-br`, `lgpd-eca-digital-minors`, `mobile-native`, `pix-pagamentos-br` / `stripe-best-practices`.

**Lacunas Identificadas -> Criação de 2 Skills Locais Enxutas no Projeto (`.agents/skills/`):**
1. `chess-core-board`: Invariantes de FEN/UCI com `chess.js`, wrapper sem re-render para `react-chessboard` e dupla codificação de setas para daltonismo.
2. `chess-engine-uci-review`: Pool de Web Worker UCI para `stockfish-19-lite-single.wasm`, fórmula Lichess de `Win%` e classificação determinística (`!!`, `!`, `Best`, `?!`, `?`, `??`).

**Escalação dos Agentes `vc-*` por Etapa:**
`vc-especificador` → `vc-arquiteto` / `vc-modelador-engenharia` → `vc-curador-contexto` + `vc-ambiente` + `vc-guardiao-arquitetura` (Trilhos) → `vc-testador-tdd` (teste vermelho primeiro!) → `vc-dev-frontend` / `vc-dev-backend` / `vc-dev-banco` / `vc-auth-identidade` → `vc-acessibilidade-fix` → `vc-testador-e2e` → `vc-revisor-codigo` + `vc-revisor-seguranca` + `vc-lgpd-compliance` → `vc-verificador-final`.

---

## 5. Design System Proprietário: "Azure Royal & Tactical" (`vc-designer-ui`)

- **Identidade Própria (Zero violação de marca):** Azul Lápis-Lazúli (`#1CB0F6` face / `#1899D6` lip 3D) + Ardósia Profunda (`#131F24` dark canvas / `#202F36` surface) + Ouro Mestre (`#FFC800`). O verde (`#58CC02`) fica exclusivo para feedback de acerto.
- **Tipografia Tripla:** `Fredoka` (Display gamificado), `Nunito` / `Plus Jakarta Sans` (UI e balões de até 2 frases), `JetBrains Mono` (`tabular-nums` para `Nf3`, `O-O`, `+1.8`).
- **Elenco Original ("A Guilda de Lápis-Lazúli"):**
  1. **Pipo, o Escudeiro** *(250–500 Elo — Seção 1)*
  2. **Mina Centelha** *(650–1050 Elo — Tática & Caça ao Erro)*
  3. **Bastião Roque** *(1100–1450 Elo — Aberturas & Estrutura)*
  4. **Dama Celina** *(1550–1850 Elo — Estratégia, Profilaxia & Finais)*
  5. **Grão-Mestre Kael** *(2000–2400+ Elo — Cálculo Kotov & Clássicos)*
- **Zero Scroll (`100dvh`) & Dupla Codificação Daltonismo:** Orçamento matemático de viewport garante barra superior + balão do tutor + tabuleiro `1:1` + barra inferior sem rolagem em celulares (`360×640+`) e desktop (`1080p`). Setas combinam **cor Okabe-Ito + padrão de traço** (sólida = bom, tracejada = ameaça, pontilhada = plano).

---

## 6. Catálogo Inicial de Regras (`RN01`–`RN12`) & Roteiro Incremental (`vc-especificador`)

As 12 regras de negócio testáveis (`RN01` lance canônico, `RN02` multi-solução via Stockfish `depth >= 14`, `RN03–RN04` corações e recarga, `RN05–RN06` ofensiva por timezone IANA + *Streak Freeze*, `RN07–RN08` *Snake Path* + *Placement Test*, `RN09–RN10` curva `Win%` e selos do *Game Review*, `RN11–RN12` *Cofre de Erros* FSRS) já estão modeladas com cenários `Dado / Quando / Então`.

### Sequência Recomendada de Execução
1. **Incremento 0 — Trilhos antes do Trem (+ Graphify Always-On):** `AGENTS.md`, `CLAUDE.md` (`graphify claude install`), `PRODUCT.md`, `DESIGN.md`, `ADR-001` e `ADR-002` (Licenças/Engines), geração do grafo inicial `graphify-out/` (`graph.json`, `GRAPH_REPORT.md`, `graph.html`), ativação do Git post-commit hook (`graphify hook install` para reconstruir AST automaticamente a cada commit sem custo de tokens), setup base + Docker Postgres + Vitest + `dependency-cruiser` + GitHub Actions 100% verdes sem código de feature.
2. **Incremento 1 — Fase 1 + Fase 2 (MVP Vertical Jogável 0–800 Elo):** Tabuleiro `react-chessboard` + `chess.js` + Web Audio SFX + Motor de Lições (4 tipos de card + validação multi-solução via Stockfish Worker) + *Snake Path* + Seções 1 e 2 populadas e validadas por teste.
3. **Incremento 2 — Fase 3 (Gamificação, Auth Anônima->Conta & Ligas):** Drizzle + Better Auth + Corações, Ofensiva, Gemas, Loja de temas e Ligas Semanais de 30 jogadores.
4. **Incremento 3 — Fase 4 (Bots Maia-2, Sandbox & Game Review):** Elenco da Guilda com Maia-2 (`MIT`) + Stockfish, Sandbox MultiPV e Revisão Pós-Partida com botão *"Tentar Novamente"*.
5. **Incremento 4 — Fase 5 (SRS FSRS & Expansão 800–2000+ Elo):** *Cofre de Erros* (`ts-fsrs`), Treinador de Aberturas e Seções 3 a 6.

> [!WARNING]
> **Atenção Regulatória Brasil (ECA Digital — Lei nº 15.211/2025):** Por ser um app gamificado com mascotes/tutores acessível a iniciantes de qualquer idade, antes do Go-Live público acionaremos `vc-lgpd-compliance` (`lgpd-eca-digital-minors`) para garantir privacidade por padrão em rankings e notificações.

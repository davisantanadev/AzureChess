# ADR-002: Política de Licenciamento Comercial (MIT / BSD / CC0-1.0) e Isolamento de Engine GPLv3 via Protocolo UCI

- **Data:** 2026-12-01
- **Status:** Aceita
- **Decisores:** Davi Santana, Equipe de Arquitetura AzureChess

## Contexto

O **AzureChess** prevê distribuição comercial e plano de assinatura (*Premium*). Uma auditoria pré-implementação identificou licenças copyleft incompatíveis com código proprietário nos pacotes frequentemente recomendados para projetos de xadrez:

- `@lichess-org/chessground` (`GPL-3.0-or-later`)
- `@lichess-org/chessops` (`GPL-3.0-or-later`)
- `maia-chess` v1 (`GPL-3.0`) e `maia3` (`AGPL-3.0` — viral inclusive para execução em servidor de rede)

A inclusão direta de qualquer um desses pacotes no bundle da aplicação ou na infraestrutura de backend comprometeria a viabilidade comercial do produto.

## Decisão

Estabelecer uma política estrita de licenciamento limpo para todo código integrado ao repositório e ao bundle:

1. **Stack Principal 100% Permissiva (`MIT` / `BSD-2-Clause` / `CC0-1.0`):**
   - **Tabuleiro UI:** `react-chessboard@^5.12.4` (`MIT`).
   - **Regras FIDE, FEN e PGN:** `chess.js@^1.4.0` (`BSD-2-Clause`).
   - **Bots Humanizados (<1800 Elo):** `CSSLab/maia2` (`MIT` para código e pesos), executado via `onnxruntime-web` (`MIT`) ou serviço próprio isolado.
   - **Repetição Espaçada (SRS):** `ts-fsrs` (`MIT`).
   - **Puzzles e Aberturas:** curadoria própria derivada do Lichess Open Database (`CC0-1.0`) e `chess-openings` (`CC0-1.0`).

2. **Isolamento Obrigatório do Stockfish (`GPL-3.0`) via Protocolo Aberto UCI:**
   - O motor analítico `stockfish-19-lite-single.wasm` (~1.7 MB, `GPL-3.0`) **não** pode ser importado, compilado ou empacotado (*bundled*) junto aos chunks TypeScript/JavaScript do aplicativo.
   - Os arquivos estáticos da engine devem residir exclusivamente em `public/engines/` como artefato independente, carregado em runtime dentro de um **Web Worker dedicado**.
   - Toda comunicação entre o app (`src/adapters/engine-stockfish/`) e a engine ocorre exclusivamente via mensagens de texto do protocolo aberto **UCI** (`uci`, `position fen ...`, `go depth ...`, `info ...`, `bestmove ...`) sob a abstração `EnginePort` (`src/contracts/`).
   - A variante `lite-single` dispensa `SharedArrayBuffer` e não impõe headers `COOP`/`COEP` restritivos ao PWA.
   - A página/documentação de atribuições deve preservar os créditos da licença GPLv3 e o link para o código-fonte correspondente do Stockfish distribuído.

3. **Bloqueio de Pacotes Proibidos:**
   - É expressamente proibido instalar ou importar `@lichess-org/chessground`, `@lichess-org/chessops`, `maia-chess` (v1) ou `maia3`.

## Alternativas Descartadas

1. **Usar `@lichess-org/chessground` + `chessops` (`GPL-3.0`):** obrigaria licenciar todo o frontend proprietário do AzureChess sob GPLv3.
2. **Hospedar `Maia-3` (`AGPL-3.0`) como API:** a licença AGPLv3 exige disponibilização do código-fonte da aplicação servida pela rede.
3. **Escrever engine própria de cálculo em TypeScript:** inviável atingir profundidade confiável (`depth >= 14`) para validação multi-solução e *Game Review* com baixo custo e alta precisão.

## Emenda 1 (2026-12-02): Apache-2.0 e Unlicense na Stack Permissiva

- **Decisor:** Davi Santana.
- **Contexto:** a Fase 3 (persistência e autenticação) introduziu dependências com licenças permissivas fora da lista original do item 1. O projeto já usava `class-variance-authority` (`Apache-2.0`).
- **Decisão:** a stack permissiva do item 1 passa a aceitar também:
  - **`Apache-2.0`** (permissiva com concessão explícita de patentes; exige preservar o arquivo `NOTICE`, quando existir, nas redistribuições): `drizzle-orm`, `@electric-sql/pglite` (somente desenvolvimento/testes), `class-variance-authority`.
  - **`Unlicense`** (dedicação ao domínio público): `postgres` (driver `postgres-js`).
- **Continuam proibidas** as licenças copyleft (`GPL`, `LGPL`, `AGPL`, `MPL`, `EPL` e similares) no bundle e no backend, com a única exceção do isolamento do Stockfish via UCI descrito no item 2.
- **Alternativa registrada:** se algum contrato ou setor jurídico recusar `Unlicense`, o driver `postgres` pode ser trocado por `pg` (`MIT`) sem mudança nas portas, pois os repositórios Drizzle dependem do tipo genérico `PgDatabase`.

## Consequências

- **Positivas:** código-fonte do AzureChess protegido para uso comercial/SaaS; compatibilidade com navegadores sem `COOP`/`COEP`; substituição simples da engine atrás da porta `EnginePort`.
- **Negativas / Trade-offs:** exige manter o artefato WASM fora do bundler (validado por *Fitness Function* `FF-04`), gerenciar ciclo de vida assíncrono do Web Worker UCI e manter seção de créditos/fonte para o módulo Stockfish em `public/engines/`.

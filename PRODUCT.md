# PRODUCT.md — AzureChess ("Duolingo de Xadrez")

## 1. Visão do Produto

O **AzureChess** é uma plataforma educacional gamificada (Web PWA standalone para Web, Mobile PWA e empacotamento desktop Windows Store `edgePWA`) que ensina xadrez do **zero absoluto (0 Elo)** até o nível avançado/mestre (**2000+ Elo**), adaptando mecânicas de retenção, micro-lições e repetição espaçada para o enxadrismo em **português do Brasil (PT-BR)**.

- **Onboarding *Guest-First*:** o aprendiz joga a primeira lição ou desafio diário antes de criar conta, com migração transparente de progresso para conta autenticada.
- **Escopo Assíncrono / Solo (Sem PvP Síncrono):** o AzureChess **não** possui partidas PvP em tempo real, matchmaking ao vivo nem chat aberto entre usuários. Toda a competição social ocorre de forma assíncrona via Ligas Semanais (coortes de 30 jogadores por XP).

---

## 2. Elenco de Tutores e Bots ("A Guilda de Lápis-Lazúli")

| Personagem | Faixa Elo | Especialidade Pedagógica & Estilo |
| --- | --- | --- |
| **Pipo, o Escudeiro** | 250–500 | Primeiros passos, regras FIDE, segurança básica das peças |
| **Mina Centelha** | 650–1050 | Tática rápida, padrões de mate, caça a erros e peças penduradas |
| **Bastião Roque** | 1100–1450 | Pilares de abertura, estrutura de peões e solidez posicional |
| **Dama Celina** | 1550–1850 | Estratégia, profilaxia e conversão de finais teóricos |
| **Grão-Mestre Kael** | 2000–2400+ | Cálculo profundo (Kotov), sacrifícios dinâmicos e partidas clássicas |

---

## 3. Roadmap Incremental em 5 Fases

| Fase | Foco Principal | Fluxos Entregues |
| --- | --- | --- |
| **Fase 1** | **Core & Tabuleiro** | Motor de regras FIDE puro (`chess.js`), contrato curricular Zod, tabuleiro interativo (`react-chessboard` + setas SVG com daltonismo + promoção/subpromoção), áudio Web Audio API de baixa latência, bancada de FEN e catálogo `/design-system`. |
| **Fase 2** | **Motor de Lições & Trilha** | UI da Trilha Linear (*Snake Path*), *Placement Test* para pular unidades, reprodutor de 4 tipos de cards (Teoria Guiada, Melhor Lance com validação multi-solução via Stockfish `depth >= 14`, Caça ao Erro e Múltipla Escolha) e Seções 1–2 (`0–800 Elo`). |
| **Fase 3** | **Gamificação, Auth & Banco** | Persistência PostgreSQL (Drizzle), autenticação *Guest* → Conta (Better Auth), XP, sistema de 5 Corações + recarga, Ofensiva diária por timezone IANA + *Streak Freeze*, Gemas, Loja de temas/peças e Ligas Semanais de 30 jogadores (Peão a Grande Mestre). |
| **Fase 4** | **Engine, Bots & Game Review** | Stockfish 19 Lite em Web Worker UCI + bots humanizados via **Maia-2** (`MIT`), 3 modos de assistência (Tutor, Amistoso, Desafio), Desafios Posicionais, Tabuleiro Sandbox com barra de avaliação/MultiPV e Revisão Pós-Partida com *"Tentar Novamente"*. |
| **Fase 5** | **SRS & Conteúdo 800–2000+ Elo** | *Cofre de Erros* com algoritmo `ts-fsrs` (Repetição Espaçada), Treinador de Aberturas (*Active Recall*) e expansão curricular das Seções 3 a 6 (Estratégia Básica, Repertório, Maestria Posicional/Finais Teóricos e Candidato a Mestre). |

---

## 4. Currículo Pedagógico (6 Seções: 0 a 2000+ Elo)

1. **Seção 1 — Primeiros Passos (0–400 Elo):** tabuleiro, notação, movimento das peças, roque, *en passant*, promoção, xeque/mate/afogamento e valor relativo.
2. **Seção 2 — Fundamentos Táticos e Sobrevivência (400–800 Elo):** peças penduradas, mates em 1, garfo, cravada, espeto, ataque descoberto e finais elementares de Dama/Torres.
3. **Seção 3 — Abertura e Estratégia Básica (800–1200 Elo):** 3 pilares da abertura, armadilhas, táticas intermediárias, finais de peões (quadrado, oposição) e colunas/peões passados.
4. **Seção 4 — Tática Avançada e Repertório (1200–1600 Elo):** cálculo de variantes/*zwischenzug*, ataque ao rei, casas fracas/postos avançados, estruturas de peões e repertório guiado.
5. **Seção 5 — Maestria Posicional e Finais Teóricos (1600–1900 Elo):** profilaxia, Lucena/Philidor, bispos de cores opostas, sacrifícios posicionais e planos de meio-jogo.
6. **Seção 6 — Candidato a Mestre (1900–2000+ Elo):** método Kotov, princípio das duas fraquezas, finais complexos/zugzwang, novidades teóricas e estudo interativo de clássicos.

---

## 5. Catálogo Inicial de Regras de Negócio (`RN01`–`RN12`)

| Regra | Descrição Verificável |
| --- | --- |
| **RN01** | Todo lance em lição é validado em forma UCI canônica (`from + to + promotion?`) sobre regras FIDE estritas. |
| **RN02** | Puzzles aceitam soluções alternativas igualmente vencedoras validadas pelo Stockfish (`depth >= 14`). |
| **RN03** | Usuário gratuito inicia com 5 corações; erros em lições consomem 1 coração (Plano Premium oferece corações ilimitados). |
| **RN04** | Corações recarregam por tempo decorrido (`ClockPort`), compra com gemas ou sessão de *"Praticar Erros"*. |
| **RN05** | Ofensiva diária (*Streak*) é computada no fuso horário IANA do usuário ao concluir ao menos 1 lição ou desafio diário. |
| **RN06** | *Streak Freeze* consumido automaticamente evita quebra da ofensiva em 1 dia de ausência. |
| **RN07** | *Snake Path* libera nós sequencialmente dentro de cada unidade/seção. |
| **RN08** | *Placement Test* permite saltar unidades anteriores mediante acerto mínimo definido por seção. |
| **RN09** | *Game Review* converte avaliação `cp`/`mate` pela curva Lichess `Win%` para atribuir selos (`!!`, `!`, `Best`, `Good`, `Book`, `?!`, `?`, `??`) e precisão `%`. |
| **RN10** | Erros (`?` e `??`) da partida alimentam o fluxo *"Tentar Novamente"* como puzzles imediatos. |
| **RN11** | *Cofre de Erros* agenda revisões por `concept_tag` e `exercise_id` usando o algoritmo FSRS (`ts-fsrs`). |
| **RN12** | Erros em revisão reduzem a estabilidade do item no FSRS e priorizam seu retorno na fila diária. |

---

## 6. Restrições Regulatórias e Fora de Escopo

- **Sem PvP síncrono:** não há relógio de partida online humano-vs-humano nem salas de desafio ao vivo.
- **ECA Digital (Lei nº 15.211/2025) & LGPD:** antes do Go-Live público, aplicar privacidade por padrão em rankings/ligas e controle parental/notificações para menores.

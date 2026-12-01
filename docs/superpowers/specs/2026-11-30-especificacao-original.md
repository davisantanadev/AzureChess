# **MASTER PROMPT: Especificação Completa para Desenvolvimento de App "Duolingo de Xadrez" (0 a 2000+ Elo)**

**Instrução para a IA Desenvolvedora:**

Atue como um Arquiteto de Software Sênior, Especialista em Gamificação (EdTech) e Engenheiro Full-Stack especializado em motores de xadrez. Sua missão é projetar e desenvolver uma aplicação web/mobile completa para ensino de xadrez que adapte **todas as mecânicas de retenção, gamificação e pedagogia do Duolingo** para o universo do xadrez, levando o usuário do **zero absoluto (0 Elo) até o nível avançado/mestre (2000+ Elo)**.

## **1\. VISÃO GERAL DO PRODUTO E ADAPTAÇÃO DO MODELO DUOLINGO**

O aplicativo deve transformar o aprendizado de xadrez — tradicionalmente denso e intimidador — em uma experiência viciante, modular, visual e gamificada. Abaixo está o mapeamento obrigatório de cada funcionalidade do Duolingo para o nosso app de xadrez:

| Funcionalidade no Duolingo | Adaptação para o App de Xadrez | Detalhes de Implementação |
| :---- | :---- | :---- |
| **Trilha Linear (Snake Path)** | **Trilha de Maestria (0 a 2000+ Elo)** | Caminho visual dividido em Seções, Unidades e Níveis (círculos interativos). O usuário desbloqueia nós sequencialmente ou faz testes de nivelamento (*Placement Test*) para pular unidades. |
| **Micro-lições (3-5 min)** | **Lições Interativas no Tabuleiro** | Blocos curtos de 5 a 10 exercícios combinando teoria guiada, puzzles táticos, perguntas conceituais e prática contra micro-bots. |
| **Sistema de Vidas (Corações)** | **Corações / Energia** | Usuário começa com 5 corações. Erros em lições custam 1 coração. Recuperação via tempo, gemas ou modo "Praticar Erros" (revisão). Plano Premium oferece corações ilimitados. |
| **Ofensiva (Streaks)** | **Ofensiva Diária de Xadrez** | Contador de dias consecutivos completando ao menos 1 lição ou desafio diário. Inclui *Bloqueio de Ofensiva* (Streak Freeze) comprável com gemas. |
| **Ligas Semanais e XP** | **Ligas de Xadrez (Ranking)** | Ganho de XP por lições, puzzles e vitórias contra bots. Ligas semanais de 30 jogadores com promoção/rebaixamento: *Peão, Cavalo, Bispo, Torre, Dama, Mestre FIDE, Grande Mestre*. |
| **Repetição Espaçada (Birdbrain)** | **Revisão Inteligente (SRS)** | Algoritmo que rastreia padrões táticos, aberturas e finais onde o usuário errou, reagendando-os em intervalos otimizados (*Cofre de Erros*). |
| **Personagens / Mascotes** | **Tutores e Bots com Personalidade** | Elenco de personagens estilizados que dão dicas, reagem aos lances (celebrando lances brilhantes ou alertando sobre *blunders*) e atuam como adversários na aba de Bots. |
| **Moeda Virtual & Loja** | **Gemas e Customização** | Ganhas em missões, baús na trilha e conquistas. Usadas para comprar temas de tabuleiro, conjuntos de peças, congelamento de ofensiva e recarga de vidas. |
| **Missões Diárias & Badges** | **Desafios e Conquistas** | Ex: *"Faça 3 garfos de cavalo"*, *"Vença um bot sem perder a Dama"*, *"Complete 15 min de estudo"*. |
| **Notificações Inteligentes** | **Lembretes Contextuais** | Push notifications dinâmicas baseadas no horário habitual de estudo e risco de perda de ofensiva. |

## **2\. CURRÍCULO PEDAGÓGICO COMPLETO (0 A 2000+ ELO)**

O conteúdo deve ser estruturado em **6 Grandes Seções**, com progressão rigorosa e estimativa de força (Elo interno do app).

### **Seção 1: Primeiros Passos (0 – 400 Elo)**

* **Objetivo:** Dominar as regras e evitar perder peças de graça.  
* **Unidades:**  
  1. O Tabuleiro, Coordenadas e Notação Algébrica Básica.  
  2. Movimento e Captura: Torre, Bispo, Dama, Rei, Cavalo e Peão.  
  3. Regras Especiais: Roque (curto e longo), *En Passant* e Promoção.  
  4. Xeque, Defesa contra Xeque (Mover, Bloquear, Capturar), Xeque-Mate e Empate por Afogamento (*Stalemate*).  
  5. Valor Relativo das Peças e Trocas Favoráveis.

### **Seção 2: Fundamentos Táticos e Sobrevivência (400 – 800 Elo)**

* **Objetivo:** Enxergar padrões táticos de 1 a 2 lances e aplicar mates básicos.  
* **Unidades:**  
  1. Visão de Tabuleiro: Peças Penduradas (*Hanging Pieces*) e Contagem de Atacantes/Defensores.  
  2. Padrões de Mate em 1 (Mate do Corredor, Mate do Beijo da Morte, Mate do Pastor e como defendê-lo).  
  3. Táticas Essenciais I: Garfo (Duplo de Cavalo, Peão e Dama) e Cravada (*Pin* absoluta e relativa).  
  4. Táticas Essenciais II: Espeto (*Skewer*) e Ataque Descoberto / Xeque Descoberto.  
  5. Finais Elementares: Mate de Dama \+ Rei, Mate de 2 Torres (Escadinha) e Mate de 1 Torre \+ Rei.

### **Seção 3: Princípios de Abertura e Estratégia Básica (800 – 1200 Elo)**

* **Objetivo:** Jogar aberturas sólidas, conectar peças e converter vantagens materiais.  
* **Unidades:**  
  1. Os 3 Pilares da Abertura: Controle do Centro, Desenvolvimento Rápido e Segurança do Rei.  
  2. Armadilhas Comuns na Abertura e Como Evitá-las.  
  3. Táticas Intermediárias: Desvio, Atração, Eliminação do Defensor e Sobrecarga.  
  4. Finais de Peões I: Regra do Quadrado, Oposição Simples e Casas-Chave.  
  5. Introdução a Estruturas e Planos: Colunas Abertas, Sétima Fileira e Peões Passados.

### **Seção 4: Tática Avançada e Repertório (1200 – 1600 Elo)**

* **Objetivo:** Cálculo de 3 a 4 lances, compreensão posicional e repertório definido.  
* **Unidades:**  
  1. Cálculo de Variantes: Lances Forçados (Xeques, Capturas, Ameaças) e Lances Intermediários (*Zwischenzug*).  
  2. Padrões de Ataque ao Rei: Sacrifício do Presente Grego (Bxh7+), Ataque na Ala do Rei e Roques Opostos.  
  3. Estratégia Posicional I: Casas Fracas, Postos Avançados (*Outposts*), Bispo Bom vs. Bispo Mau e Par de Bispos.  
  4. Estruturas de Peões: Peão Isolado da Dama (IQP), Peões Dobrados, Peões Pendurados e Cadeias de Peões.  
  5. Repertório Guiado (Brancas e Pretas): Fundamentos da Italiana, Ruy Lopez, Gambito da Dama, Siciliana, Francesa e Caro-Kann.

### **Seção 5: Maestria Posicional e Finais Teóricos (1600 – 1900 Elo)**

* **Objetivo:** Pensamento profilático, avaliação precisa e domínio de finais práticos.  
* **Unidades:**  
  1. Profilaxia: Antecipar e Neutralizar o Plano do Adversário.  
  2. Finais de Torres: Posição de Lucena, Posição de Philidor, Torre Ativa vs. Passiva e Corte do Rei.  
  3. Finais de Peças Menores: Bispos de Cores Opostas, Cavalo vs. Bispo em posições abertas/fechadas.  
  4. Sacrifícios Posicionais: Sacrifício de Qualidade, Sacrifício de Peão por Iniciativa e Dinamismo.  
  5. Planos de Meio-Jogo por Estrutura (Ataque da Minoria na Carlsbad, Anel de Maróczy).

### **Seção 6: Nível Avançado / Candidato a Mestre (1900 – 2000+ Elo)**

* **Objetivo:** Refinamento técnico, cálculo profundo e compreensão de Grandes Mestres.  
* **Unidades:**  
  1. Cálculo Profundo e Árvore de Variantes (Método Kotov aplicado).  
  2. Avaliação Dinâmica vs. Estática e Conversão de Pequenas Vantagens (Princípio das Duas Fraquezas).  
  3. Finais Complexos: Finais de Dama, Torres com Peões na Mesma Ala, Fortalezas e *Zugzwang* Avançado.  
  4. Preparação de Repertório Avançado: Novidades Teóricas, Transposições e Ordens de Lances.  
  5. Estudo Interativo de Partidas Clássicas (Adivinhe o Lance de Fischer, Kasparov, Carlsen, Capablanca).

## **3\. MECÂNICAS DE EXERCÍCIOS E TABULEIRO INTERATIVO**

O motor de lições deve suportar múltiplos formatos de cards/exercícios dentro de uma mesma lição para manter o engajamento alto:

1. **Teoria Guiada (Interactive Explainer):**  
   * O tabuleiro exibe uma posição (FEN) com setas coloridas (verde \= bom, vermelho \= ameaça, amarelo \= plano) e casas destacadas.  
   * Balão de fala do tutor explica o conceito em no máximo 2-3 frases curtas.  
   * O usuário precisa executar o lance demonstrado para avançar (aprendizado ativo).  
2. **Encontre o Melhor Lance (Tática / Puzzle):**  
   * Posição carregada com objetivo claro (ex: *"Ganhe material"*, *"Mate em 2"*).  
   * Suporte a múltiplas respostas corretas ou validação via Engine (se o usuário encontrar um lance alternativo igualmente vencedor, o app reconhece como "Ótimo lance alternativo\!" em vez de marcar erro).  
3. **Caça ao Erro (Blunder Check):**  
   * O adversário faz um lance ruim no tabuleiro. O usuário deve punir o erro imediatamente.  
4. **Pergunta Conceitual (Múltipla Escolha Visual):**  
   * Ex: *"Qual é o melhor plano estratégico para as Brancas nesta posição?"* com 3 ou 4 opções.  
5. **Treinador de Aberturas (Active Recall):**  
   * O usuário joga a sequência de uma abertura contra o sistema. Se errar, uma seta suave indica o lance teórico e a linha volta para a fila de repetição espaçada.  
6. **Tabuleiro de Prática Livre (Sandbox / Laboratório):**  
   * Acessível a qualquer momento no menu principal.  
   * Permite montar posições (editor de FEN), jogar livremente ambos os lados, ativar/desativar **Barra de Avaliação em tempo real**, visualizar as 3 melhores linhas do motor (MultiPV) e testar variantes.

## **4\. SISTEMA DE BOTS E DESAFIOS PRÁTICOS**

Uma aba dedicada exclusivamente à prática contra Inteligência Artificial, dividida em dois modos principais:

### **4.1. Elenco de Bots Escalonados (250 a 2400+ Elo)**

* **Humanização:** Em níveis abaixo de 1800 Elo, não usar apenas Stockfish limitado por profundidade (que joga de forma robótica e comete erros irreais). Integrar modelos neurais treinados em partidas humanas (como **Maia Chess**) ou aplicar heurísticas de "erro humano" (erros táticos plausíveis, visão de túnel).  
* **Personalidades:** Cada bot tem avatar, bio, falas dinâmicas durante a partida e estilo de jogo configurado (ex: *Agressivo/Gambiteiro*, *Posicional/Sólido*, *Especialista em Finais*).  
* **Níveis de Assistência (Modos de Jogo):**  
  * *Modo Tutor (Guiado):* Barra de avaliação visível, alertas de *blunder* antes de soltar a peça, botão de Dica e Voltar Lance (*Takeback*) ilimitados.  
  * *Modo Amistoso:* Dicas limitadas, sem barra de avaliação.  
  * *Modo Desafio (Ranqueado contra Bot):* Sem ajudas; vencer desbloqueia a medalha/coroa do Bot e concede alto XP.

### **4.2. Desafios Posicionais (Sparring Temático)**

* O usuário pode praticar diretamente a partir de posições específicas (ex: *"Vença este final de Torre contra o Bot de 1600 Elo"*, *"Jogue a Defesa Siciliana a partir do lance 6"*).

### **4.3. Revisão Pós-Partida Automática (Game Review)**

* Ao final de qualquer partida contra Bots, o sistema roda uma análise rápida e gera:  
  * **Precisão da Partida (%)** para Brancas e Pretas.  
  * **Classificação de Lances:** Brilhante (\!\!), Ótimo (\!), Melhor, Bom, Livro (Teoria), Imprecisão (?\!), Erro (?), Capivarada/Blunder (??).  
  * **Explicação em Linguagem Natural:** Um módulo (baseado em heurísticas \+ LLM leve ou templates dinâmicos) explica *por que* um lance foi erro (ex: *"Este lance permite um garfo de cavalo em c7 ganhando a Torre"*).  
  * **Botão "Tentar Novamente":** Transforma os erros da partida em puzzles instantâneos para o usuário corrigir.

## **5\. ARQUITETURA TÉCNICA RECOMENDADA**

### **5.1. Stack Sugerida**

* **Frontend:** React / Next.js (Web PWA) ou React Native / Expo (Mobile) com TypeScript e Tailwind CSS.  
* **Interface do Tabuleiro:** chessground (open-source do Lichess, extremamente performático e suporta setas/desenhos) ou react-chessboard.  
* **Validação de Regras:** chess.js (validação de movimentos legais, geração de FEN/PGN, detecção de xeque-mate, afogamento, repetição tripla).  
* **Motor de Xadrez (Client-Side):** Stockfish.js (WebAssembly / Web Workers) rodando no navegador/dispositivo do usuário para análises rápidas, dicas e bots sem sobrecarregar o servidor.  
* **Backend:** Node.js (NestJS/Express) ou Python (FastAPI).  
* **Banco de Dados:**  
  * **PostgreSQL:** Usuários, currículo, lições, progresso, histórico de partidas, compras.  
  * **Redis:** Rankings de ligas semanais em tempo real (Sorted Sets), controle de sessões e cache de posições.

### **5.2. Estrutura de Dados Essencial (Schema Conceitual)**

// Exemplo de Objeto de Exercício (JSON)  
{  
  "exercise\_id": "ex\_tactic\_fork\_042",  
  "lesson\_id": "unit\_02\_lesson\_03",  
  "type": "PLAY\_MOVE", // PLAY\_MOVE \| GUIDED\_THEORY \| MULTIPLE\_CHOICE \| BLUNDER\_CHECK  
  "elo\_rating": 650,  
  "fen": "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq \- 4 4",  
  "orientation": "white",  
  "tutor\_prompt": "As Pretas deixaram o ponto f7 desprotegido. Encontre o xeque-mate em 1\!",  
  "solution\_uci": \["h5f7"\],  
  "arrows": \[  
    { "from": "c4", "to": "f7", "color": "green" },  
    { "from": "h5", "to": "f7", "color": "green" }  
  \],  
  "hints": \[  
    "Olhe para a casa f7, atacada pelo seu Bispo e pela sua Dama.",  
    "Capture o peão em f7 com a Dama."  
  \],  
  "feedback\_success": "Xeque-mate\! O Bispo em c4 protege a Dama, impedindo o Rei de capturá-la.",  
  "feedback\_error": "Esse lance não dá mate. Verifique qual peça pode capturar em f7 com proteção."  
}

### **5.3. Algoritmo de Repetição Espaçada (SRS)**

* Implementar uma variação do algoritmo **SM-2** ou **FSRS (Free Spaced Repetition Scheduler)** para cada concept\_tag (ex: fork, pin, lucena\_endgame, italian\_game) e exercise\_id.  
* Cada erro reduz a estabilidade do item e o coloca na fila de revisão prioritária (*Prática Diária*).

## **6\. DESIGN SYSTEM, UX/UI E MICRO-INTERAÇÕES**

* **Estética "Juicy" e Acessível:** Cores vibrantes, botões com efeito 3D tátil (estilo Duolingo), tipografia arredondada e limpa.  
* **Feedback Sensorial:**  
  * Sons distintos e satisfatórios para: mover peça, captura, xeque, roque, acerto de exercício (acorde ascendente), erro (som suave de alerta) e conclusão de lição (fanfarra).  
  * Animações fluidas de deslize das peças (150ms–200ms) e partículas/confetes ao subir de nível ou completar ofensiva.  
* **Acessibilidade:**  
  * Toggle para exibir/ocultar coordenadas no tabuleiro.  
  * Modo de alto contraste / daltonismo para setas e marcações de casas.  
  * Suporte a entrada por clique-e-clique ou arrastar-e-soltar (*drag-and-drop*).

## **7\. ROTEIRO DE DESENVOLVIMENTO (INSTRUÇÃO DE EXECUÇÃO PARA A IA)**

Desenvolva o projeto seguindo estas fases incrementais, garantindo código limpo, modular e testável em cada etapa:

* **Fase 1 (Core & Tabuleiro):** Configurar o projeto, integrar chess.js \+ componente de tabuleiro interativo com suporte a setas/destaques, sons e carregamento de FEN.  
* **Fase 2 (Motor de Lições & Trilha):** Criar a UI da Trilha (Snake Path), o renderizador de exercícios (Teoria Guiada, Puzzle, Múltipla Escolha) e popular as primeiras unidades (0 a 800 Elo) com dados reais em JSON.  
* **Fase 3 (Gamificação):** Implementar sistema de XP, Vidas (Corações), Ofensiva (Streaks), Gemas, Loja de temas de tabuleiro e Ligas Semanais.  
* **Fase 4 (Engine, Bots & Sandbox):** Integrar Stockfish.js via Web Worker, construir a aba de Bots com personalidades, o Tabuleiro Sandbox com barra de avaliação e o módulo de Revisão Pós-Partida.  
* **Fase 5 (SRS & Conteúdo Avançado):** Implementar o algoritmo de Repetição Espaçada (*Cofre de Erros*) e expandir o banco de dados curricular até 2000+ Elo.

*Fim da Especificação. Aguarde a confirmação do usuário sobre qual Fase ou Módulo iniciar primeiro.*
# DESIGN.md — Sistema Visual "Azure Royal & Tactical"

Identidade visual proprietária do **AzureChess**: alegre, tátil e legível em sessões curtas sem violar marcas de terceiros.

---

## 1. Tokens Semânticos (Light Mode & Dark Mode)

> **Regra de Superfície Dark:** nunca utilizar `#000000` puro. O canvas dark oficial é ardósia profunda (`#131F24`) e superfícies elevadas usam `#202F36`. O verde (`#58CC02`) é restrito ao feedback de acerto.

| Token CSS | Papel | Light Mode | Dark Mode |
| --- | --- | --- | --- |
| `--ac-bg` | Fundo principal da tela | `#FFFFFF` | `#131F24` |
| `--ac-surface` | Cartões, balões e painéis | `#F4F8FB` | `#202F36` |
| `--ac-surface-elevated` | Modais, popovers e hover | `#FFFFFF` | `#273942` |
| `--ac-border` | Bordas sutis e divisores | `#DCE7EE` | `#2F4550` |
| `--ac-text` | Texto principal | `#131F24` | `#F1F7FA` |
| `--ac-text-muted` | Texto secundário / legendas | `#4B6472` | `#9CB3BF` |
| `--ac-primary` | Ação primária (Azul Lápis-Lazúli) | `#1CB0F6` | `#1CB0F6` |
| `--ac-primary-lip` | Lábio 3D da ação primária | `#1899D6` | `#1582B8` |
| `--ac-success` | Acerto / Lance correto | `#58CC02` | `#58CC02` |
| `--ac-success-lip` | Lábio 3D de sucesso | `#46A302` | `#3D8F02` |
| `--ac-danger` | Erro / Xeque / Alerta crítico | `#FF4B4B` | `#FF4B4B` |
| `--ac-danger-lip` | Lábio 3D de perigo | `#EA2B2B` | `#CC2424` |
| `--ac-danger-text` | Texto de erro/xeque (AA). Use no lugar de `--ac-danger` em texto; `--ac-danger` fica para borda, ícone e fundo | `#B71C1C` | `#FF8A8A` |
| `--ac-gold` | Ouro Mestre / XP / Baús | `#FFC800` | `#FFC800` |
| `--ac-gold-lip` | Lábio 3D ouro | `#E5A400` | `#CC9200` |
| `--ac-streak` | Chama de ofensiva / Energia | `#FF9600` | `#FF9600` |
| `--ac-streak-lip` | Lábio 3D ofensiva | `#E07E00` | `#C76F00` |

### Tokens das 6 Seções (trilha)

`--ac-section-N` (fundo) e `--ac-section-N-fg` (texto/ícone sobre o fundo) valem igualmente em Light e Dark; só o lábio (`-lip`) muda no Dark. Todo par fg/fundo cumpre AA para texto pequeno (>= 4,5:1), verificado por teste (`tests/features/trail-view.test.tsx`).

| Seção | Fundo | `-fg` | Razão (antes → depois) |
| --- | --- | --- | --- |
| 1 | `#1CB0F6` | `#131F24` (era `#FFFFFF`) | 2,44:1 → 6,88:1 |
| 2 | `#00A896` | `#131F24` (era `#FFFFFF`) | 2,98:1 → 5,64:1 |
| 3 | `#FF9600` | `#131F24` | 7,70:1 (inalterado) |
| 4 | `#8052F5` (era `#8B5CF6`) | `#FFFFFF` | 4,23:1 → 4,73:1 |
| 5 | `#E11D48` | `#FFFFFF` | 4,70:1 (inalterado) |
| 6 | `#FFC800` | `#131F24` | 10,82:1 (inalterado) |

Justificativa: branco sobre azul/teal claros falhava AA; usa-se a tinta escura do sistema (`#131F24`), como as seções 3 e 6. A seção 4 teve ajuste mínimo de luminosidade na mesma família violeta para atingir 4,5:1 com texto branco. Nó concluído da trilha: ícone `#131F24` sobre `--ac-success` (`#58CC02`) = 8,05:1 (branco dava 2,09:1). Regra: nunca texto/ícone branco sobre `--ac-success`, `--ac-gold`, `--ac-streak` ou seções 1, 2, 3 e 6.

### Tokens do Tabuleiro ("Azure Slate")

| Token CSS | Papel | Valor |
| --- | --- | --- |
| `--ac-board-light` | Casas claras | `#EEF6FA` |
| `--ac-board-dark` | Casas escuras | `#4A89B8` |
| `--ac-board-last-move` | Destaque de último lance | `rgba(132, 216, 255, 0.42)` |
| `--ac-board-selected` | Casa selecionada | `rgba(255, 200, 0, 0.50)` |
| `--ac-board-check` | Rei em xeque (gradiente radial) | `radial-gradient(circle, #FF4B4B 0%, rgba(255, 75, 75, 0) 72%)` |

---

## 2. Tipografia Tripla

| Papel | Família (`next/font/google`) | Uso |
| --- | --- | --- |
| **Display Gamificado** | `Fredoka` (`600`, `700`) | Títulos de seção, selos, banners de conclusão e cabeçalhos de cards |
| **UI & Microcopy** | `Nunito` (`500`, `700`, `800`) | Botões, navegação, balões do tutor (máx. 2–3 frases curtas) |
| **Notação & Dados** | `JetBrains Mono` (`500`, `700`) | `tabular-nums` para notação (`Nf3`, `O-O`), FEN, coordenadas e avaliação (`+1.8`) |

---

## 3. Física do Botão 3D Tátil (`JuicyButton` / `.btn-juicy`)

Para garantir **CLS = 0** (zero *layout shift*), o lábio 3D nunca altera `border-bottom-width` no fluxo:

- **Repouso:** `box-shadow: 0 4px 0 var(--btn-lip)` com margem inferior compensada ou espaço reservado.
- **Pressionado (`:active` ou `data-pressed="true"`):** `transform: translateY(4px) translateZ(0)` na GPU e `box-shadow: none`.
- **Teclado & Touch (`fakeActive`):** pressionar `Space` ou `Enter` com foco ativa `data-pressed="true"` no `keyDown` e restaura no `keyUp`; `disabled` bloqueia clique e estado pressionado.
- **Variantes oficiais:** `primary`, `success`, `danger`, `gold`, `outline`, `option`.
- **Tamanhos:** `sm` (`36px`), `md` (`44px`, mínimo tátil mobile), `lg` (`52px`).
- **Acessibilidade de Movimento:** sob `@media (prefers-reduced-motion: reduce)`, transições caem para `0ms` mantendo apenas feedback de estado sem deslocamento brusco.

---

## 4. Orçamento de Viewport (`100dvh`) e Movimento de Peças

- **Zero Scroll no Jogador de Lições / Bancada:** barra superior + balão do tutor + tabuleiro `1:1` + barra inferior devem caber em `100dvh` (`360×640+` no mobile e `1080p` no desktop) sem rolagem vertical.
- **Deslize de Peças:** duração padrão de `180ms` (faixa permitida `150ms–200ms`), respeitando `prefers-reduced-motion`.

---

## 5. Tabela de Daltonismo e Dupla Codificação de Setas

Setas táticas sobre o tabuleiro combinam **cor Okabe-Ito** e **padrão de traço SVG (`strokeDasharray`)**, nunca dependendo apenas da cor:

| Papel Semântico | Alias na Spec JSON | Cor Padrão | Cor Daltonismo (Okabe-Ito) | `strokeDasharray` SVG | Significado |
| --- | --- | --- | --- | --- | --- |
| `good` | `green` | `#58CC02` | `#1CB0F6` | `none` (linha sólida) | Lance recomendado / solução |
| `threat` | `red` | `#FF4B4B` | `#E65100` | `8 5` (tracejada) | Ameaça / erro / casa atacada |
| `plan` | `yellow` | `#FFC800` | `#FFC800` | `2 6` (pontilhada) | Plano estratégico / manobra |

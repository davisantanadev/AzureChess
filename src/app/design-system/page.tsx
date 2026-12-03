import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, CheckCircle2, Flame, Sparkles, Trophy } from 'lucide-react';
import type { ArrowRole } from '@/core';
import { resolveArrowVisual, type ArrowVisualSpec } from '@/shared/board/arrow-palette';
import { AppNav } from '@/shared/design-system/app-nav';
import {
  JuicyButton,
  type JuicyButtonSize,
  type JuicyButtonVariant,
} from '@/shared/design-system/juicy-button';
import { DesignSystemToolbar } from './design-system-toolbar';

export const metadata: Metadata = {
  title: 'Design System — AzureChess',
  description:
    'Catálogo vivo do sistema visual proprietário "Azure Royal & Tactical": tokens, tipografia, botões 3D, faixas Elo e setas acessíveis.',
};

interface ColorTokenItem {
  token: string;
  role: string;
  lightHex: string;
  darkHex: string;
  previewStyle: string;
}

const COLOR_TOKENS: readonly ColorTokenItem[] = [
  {
    token: '--ac-bg',
    role: 'Fundo principal (nunca #000000 no dark)',
    lightHex: '#FFFFFF',
    darkHex: '#131F24',
    previewStyle: 'var(--ac-bg)',
  },
  {
    token: '--ac-surface',
    role: 'Cartões, balões e painéis',
    lightHex: '#F4F8FB',
    darkHex: '#202F36',
    previewStyle: 'var(--ac-surface)',
  },
  {
    token: '--ac-surface-elevated',
    role: 'Modais, popovers e superfícies elevadas',
    lightHex: '#FFFFFF',
    darkHex: '#273942',
    previewStyle: 'var(--ac-surface-elevated)',
  },
  {
    token: '--ac-border',
    role: 'Bordas sutis e divisores',
    lightHex: '#DCE7EE',
    darkHex: '#2F4550',
    previewStyle: 'var(--ac-border)',
  },
  {
    token: '--ac-primary',
    role: 'Ação primária (Azul Lápis-Lazúli)',
    lightHex: '#1CB0F6',
    darkHex: '#1CB0F6',
    previewStyle: 'var(--ac-primary)',
  },
  {
    token: '--ac-success',
    role: 'Acerto / Lance correto',
    lightHex: '#58CC02',
    darkHex: '#58CC02',
    previewStyle: 'var(--ac-success)',
  },
  {
    token: '--ac-danger',
    role: 'Erro / Xeque / Alerta crítico',
    lightHex: '#FF4B4B',
    darkHex: '#FF4B4B',
    previewStyle: 'var(--ac-danger)',
  },
  {
    token: '--ac-danger-text',
    role: 'Texto de erro / xeque (contraste AA)',
    lightHex: '#B71C1C',
    darkHex: '#FF8A8A',
    previewStyle: 'var(--ac-danger-text)',
  },
  {
    token: '--ac-gold',
    role: 'Ouro Mestre / XP / Baús',
    lightHex: '#FFC800',
    darkHex: '#FFC800',
    previewStyle: 'var(--ac-gold)',
  },
  {
    token: '--ac-streak',
    role: 'Chama de ofensiva / Energia',
    lightHex: '#FF9600',
    darkHex: '#FF9600',
    previewStyle: 'var(--ac-streak)',
  },
  {
    token: '--ac-board-light',
    role: 'Casas claras ("Azure Slate")',
    lightHex: '#EEF6FA',
    darkHex: '#EEF6FA',
    previewStyle: 'var(--ac-board-light)',
  },
  {
    token: '--ac-board-dark',
    role: 'Casas escuras ("Azure Slate")',
    lightHex: '#4C8BBA',
    darkHex: '#4C8BBA',
    previewStyle: 'var(--ac-board-dark)',
  },
  {
    token: '--ac-board-coord-on-light',
    role: 'Coordenadas sobre casa clara (>= 4,5:1)',
    lightHex: '#1F5580',
    darkHex: '#1F5580',
    previewStyle: 'var(--ac-board-coord-on-light)',
  },
  {
    token: '--ac-board-coord-on-dark',
    role: 'Coordenadas sobre casa escura (>= 4,5:1)',
    lightHex: '#131F24',
    darkHex: '#131F24',
    previewStyle: 'var(--ac-board-coord-on-dark)',
  },
];

/** Temas de tabuleiro (valores de `src/app/globals.css`, blocos `[data-board-theme]`). */
const BOARD_THEMES: ReadonlyArray<{
  id: string;
  name: string;
  light: string;
  dark: string;
  coordOnLight: string;
  coordOnDark: string;
}> = [
  {
    id: 'azure_slate',
    name: 'Azure Slate (grátis)',
    light: '#EEF6FA',
    dark: '#4C8BBA',
    coordOnLight: '#1F5580',
    coordOnDark: '#131F24',
  },
  {
    id: 'board_theme_emerald',
    name: 'Esmeralda Tática',
    light: '#EDF6E6',
    dark: '#46A06A',
    coordOnLight: '#1B5233',
    coordOnDark: '#131F24',
  },
  {
    id: 'board_theme_classic_wood',
    name: 'Madeira Clássica',
    light: '#F9EEDA',
    dark: '#9A6B3C',
    coordOnLight: '#5E3A18',
    coordOnDark: '#FFFFFF',
  },
  {
    id: 'board_theme_royal_night',
    name: 'Noite Real',
    light: '#E4E9F7',
    dark: '#5A6BB0',
    coordOnLight: '#26346B',
    coordOnDark: '#FFFFFF',
  },
];

const BUTTON_VARIANTS: ReadonlyArray<{
  variant: JuicyButtonVariant;
  label: string;
  description: string;
}> = [
  { variant: 'primary', label: 'Primário (Azul)', description: 'CTA principal e navegação' },
  { variant: 'success', label: 'Sucesso (Verde)', description: 'Confirmação de lance correto' },
  { variant: 'danger', label: 'Perigo (Vermelho)', description: 'Alerta crítico ou desistir' },
  { variant: 'gold', label: 'Ouro Mestre', description: 'Conquistas, baús e maestria' },
  { variant: 'outline', label: 'Contorno', description: 'Ações secundárias neutras' },
  { variant: 'option', label: 'Opção Tátil', description: 'Alternativas e toggles com estado' },
];

const BUTTON_SIZES: ReadonlyArray<{ size: JuicyButtonSize; label: string; heightSpec: string }> = [
  { size: 'sm', label: 'Compacto (sm)', heightSpec: 'min-h 36px' },
  { size: 'md', label: 'Padrão Mobile (md)', heightSpec: 'min-h 44px' },
  { size: 'lg', label: 'Destaque (lg)', heightSpec: 'min-h 52px' },
];

const ELO_SECTIONS: ReadonlyArray<{
  section: '1' | '2' | '3' | '4' | '5' | '6';
  title: string;
  eloRange: string;
  tutor: string;
  summary: string;
}> = [
  {
    section: '1',
    title: 'Seção 1 · Primeiros Passos',
    eloRange: '0–400 Elo',
    tutor: 'Pipo, o Escudeiro',
    summary: 'Movimento das peças, roque, en passant, promoção, xeque e afogamento.',
  },
  {
    section: '2',
    title: 'Seção 2 · Fundamentos Táticos',
    eloRange: '400–800 Elo',
    tutor: 'Mina Centelha',
    summary: 'Peças penduradas, mates em 1, garfo, cravada, espeto e ataque descoberto.',
  },
  {
    section: '3',
    title: 'Seção 3 · Abertura e Estratégia Básica',
    eloRange: '800–1200 Elo',
    tutor: 'Bastião Roque',
    summary: 'Pilares da abertura, oposição, regra do quadrado e peões passados.',
  },
  {
    section: '4',
    title: 'Seção 4 · Tática Avançada e Repertório',
    eloRange: '1200–1600 Elo',
    tutor: 'Dama Celina',
    summary: 'Zwischenzug, ataque ao rei, postos avançados e estruturas de peões.',
  },
  {
    section: '5',
    title: 'Seção 5 · Maestria Posicional e Finais',
    eloRange: '1600–1900 Elo',
    tutor: 'Dama Celina',
    summary: 'Profilaxia, posições de Lucena e Philidor e sacrifícios posicionais.',
  },
  {
    section: '6',
    title: 'Seção 6 · Candidato a Mestre',
    eloRange: '1900–2000+ Elo',
    tutor: 'Grão-Mestre Kael',
    summary: 'Árvore de Kotov, princípio das duas fraquezas, zugzwang e clássicos.',
  },
];

const ARROW_ROLES: ReadonlyArray<{ role: ArrowRole; alias: string; title: string }> = [
  { role: 'good', alias: 'green', title: 'Lance Recomendado / Solução (good)' },
  { role: 'threat', alias: 'red', title: 'Ameaça / Erro / Casa Atacada (threat)' },
  { role: 'plan', alias: 'yellow', title: 'Plano Estratégico / Manobra (plan)' },
];

function ArrowPreviewSvg({ idPrefix, spec }: { idPrefix: string; spec: ArrowVisualSpec }) {
  const markerId = `ds-marker-${idPrefix}`;
  return (
    <svg
      viewBox="0 0 140 36"
      className="h-9 w-full max-w-[11rem] rounded-lg border border-ac-border bg-[#4A89B8]/20 px-2"
      aria-label={`${spec.label} (${spec.stroke})`}
    >
      <defs>
        <marker
          id={markerId}
          viewBox="0 0 10 10"
          refX="6.5"
          refY="5"
          markerWidth="3.2"
          markerHeight="3.2"
          orient="auto-start-reverse"
          markerUnits="strokeWidth"
        >
          {spec.markerShape === 'hollow-sharp' ? (
            <polygon
              points="1 1.5, 8.6 5, 1 8.5"
              fill="#FFFFFF"
              stroke={spec.stroke}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          ) : spec.markerShape === 'diamond-dot' ? (
            <polygon points="5 1, 9 5, 5 9, 1 5" fill={spec.stroke} />
          ) : (
            <polygon points="0.5 1, 9.2 5, 0.5 9" fill={spec.stroke} />
          )}
        </marker>
      </defs>
      <path
        d="M 14 18 L 118 18"
        fill="none"
        stroke={spec.stroke}
        strokeWidth="4.2"
        strokeDasharray={spec.dashArray ?? 'none'}
        strokeLinecap="butt"
        markerEnd={`url(#${markerId})`}
      />
    </svg>
  );
}

export default function DesignSystemPage() {
  return (
    <div className="min-h-dvh bg-ac-bg text-ac-text">
      <div className="border-b-2 border-ac-border bg-ac-bg">
        <AppNav className="mx-auto max-w-6xl px-4 py-2 sm:px-6" />
      </div>
      <header className="sticky top-0 z-20 border-b-2 border-ac-border bg-ac-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-ac-border bg-ac-surface-elevated px-3 text-xs font-extrabold text-ac-text shadow-[0_3px_0_var(--ac-border)] transition hover:brightness-103 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-focus-ring)] sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4 text-ac-primary" aria-hidden="true" />
              <span>Voltar para a Bancada</span>
            </Link>

            <div>
              <h1 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
                Azure Royal &amp; Tactical
              </h1>
              <p className="text-xs font-bold text-ac-text-muted">
                Catálogo Vivo de Tokens, Componentes Táteis e Acessibilidade
              </p>
            </div>
          </div>

          <DesignSystemToolbar />
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
        {/* 1. Paleta de Tokens Semânticos */}
        <section aria-labelledby="tokens-heading" className="space-y-4">
          <div>
            <h2 id="tokens-heading" className="font-display text-2xl font-bold">
              1. Tokens Semânticos &amp; Paleta &ldquo;Azure Slate&rdquo;
            </h2>
            <p className="mt-1 text-sm font-semibold text-ac-text-muted">
              Superfícies claras e ardósia profunda no modo escuro (sem preto puro{' '}
              <code className="font-mono-notation">#000000</code>), preservando o verde{' '}
              <code className="font-mono-notation">#58CC02</code> exclusivamente para acerto.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {COLOR_TOKENS.map((item) => (
              <div
                key={item.token}
                className="flex items-center gap-3.5 rounded-2xl border-2 border-ac-border bg-ac-surface p-3.5"
              >
                <div
                  className="h-12 w-12 shrink-0 rounded-xl border-2 border-ac-border shadow-inner"
                  style={{ background: item.previewStyle }}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-mono-notation truncate text-xs font-bold text-ac-text">
                    {item.token}
                  </p>
                  <p className="text-xs font-semibold text-ac-text-muted">{item.role}</p>
                  <p className="font-mono-notation mt-1 text-[11px] font-medium text-ac-text-muted">
                    Light {item.lightHex} · Dark {item.darkHex}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <h3 className="font-display text-lg font-bold">Temas de tabuleiro</h3>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {BOARD_THEMES.map((theme) => (
              <li
                key={theme.id}
                className="flex items-center gap-3.5 rounded-2xl border-2 border-ac-border bg-ac-surface p-3.5"
              >
                <div
                  className="flex shrink-0 overflow-hidden rounded-xl border-2 border-ac-border"
                  aria-hidden="true"
                >
                  <span className="h-12 w-6" style={{ background: theme.light }} />
                  <span className="h-12 w-6" style={{ background: theme.dark }} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ac-text">{theme.name}</p>
                  <p className="font-mono-notation text-[11px] font-medium text-ac-text-muted">
                    Clara {theme.light} · Escura {theme.dark}
                  </p>
                  <p className="font-mono-notation text-[11px] font-medium text-ac-text-muted">
                    Coord. sobre clara {theme.coordOnLight} · sobre escura {theme.coordOnDark}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* 2. Botões 3D Táteis (JuicyButton) */}
        <section aria-labelledby="buttons-heading" className="space-y-4">
          <div>
            <h2 id="buttons-heading" className="font-display text-2xl font-bold">
              2. Física do Botão 3D Tátil (JuicyButton — CLS = 0)
            </h2>
            <p className="mt-1 text-sm font-semibold text-ac-text-muted">
              Lábio inferior de <code className="font-mono-notation">4px</code> via{' '}
              <code className="font-mono-notation">box-shadow</code> com deslocamento GPU{' '}
              <code className="font-mono-notation">translateY(4px)</code> sem alterar a altura de
              fluxo.
            </p>
          </div>

          <div className="rounded-2xl border-2 border-ac-border bg-ac-surface p-5">
            <h3 className="font-display text-base font-bold">As 6 Variantes Oficiais</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {BUTTON_VARIANTS.map((entry) => (
                <div
                  key={entry.variant}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-ac-border bg-ac-surface-elevated p-3.5"
                >
                  <div>
                    <p className="font-mono-notation text-xs font-bold text-ac-primary">
                      variant=&quot;{entry.variant}&quot;
                    </p>
                    <p className="text-xs font-semibold text-ac-text-muted">{entry.description}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <JuicyButton variant={entry.variant} size="md">
                      {entry.label}
                    </JuicyButton>
                    {entry.variant === 'option' ? (
                      <JuicyButton variant="option" size="md" selected>
                        Selecionada
                      </JuicyButton>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-ac-border pt-5 md:grid-cols-2">
              <div>
                <h3 className="font-display text-base font-bold">Escala de Tamanhos Táteis</h3>
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  {BUTTON_SIZES.map((sz) => (
                    <div key={sz.size} className="space-y-1">
                      <JuicyButton variant="primary" size={sz.size}>
                        {sz.label}
                      </JuicyButton>
                      <p className="font-mono-notation text-center text-[11px] text-ac-text-muted">
                        {sz.heightSpec}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-display text-base font-bold">Estado Desabilitado (disabled)</h3>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <JuicyButton variant="primary" disabled>
                    Primário Inativo
                  </JuicyButton>
                  <JuicyButton variant="success" disabled>
                    Confirmar Lance
                  </JuicyButton>
                  <JuicyButton variant="outline" disabled>
                    Pedir Dica
                  </JuicyButton>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Selos das 6 Seções Curriculares (0 a 2000+ Elo) */}
        <section aria-labelledby="elo-badges-heading" className="space-y-4">
          <div>
            <h2 id="elo-badges-heading" className="font-display text-2xl font-bold">
              3. Selos de Seção Curricular (0–2000+ Elo) &amp; Guilda de Lápis-Lazúli
            </h2>
            <p className="mt-1 text-sm font-semibold text-ac-text-muted">
              Cada seção aplica o escopo CSS{' '}
              <code className="font-mono-notation">[data-section=&quot;1..6&quot;]</code> com cor de
              destaque, lábio 3D e contraste AA dedicados.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
            {ELO_SECTIONS.map((sec) => (
              <article
                key={sec.section}
                data-section={sec.section}
                className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-ac-border bg-ac-surface p-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-xl bg-ac-section-accent px-3 py-1 font-display text-xs font-bold text-ac-section-fg"
                      style={{ boxShadow: '0 3px 0 var(--ac-section-lip)' }}
                    >
                      <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{sec.eloRange}</span>
                    </span>
                    <span className="text-xs font-extrabold text-ac-text-muted">{sec.tutor}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-ac-text">{sec.title}</h3>
                  <p className="text-xs font-semibold text-ac-text-muted">{sec.summary}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 4. Tipografia Tripla */}
        <section aria-labelledby="typography-heading" className="space-y-4">
          <div>
            <h2 id="typography-heading" className="font-display text-2xl font-bold">
              4. Tipografia Tripla (Fredoka · Nunito · JetBrains Mono)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border-2 border-ac-border bg-ac-surface p-4">
              <p className="font-mono-notation text-xs font-bold text-ac-primary">
                Fredoka (600, 700) · --font-display
              </p>
              <p className="mt-2 font-display text-2xl font-bold">Xeque-Mate Descoberto!</p>
              <p className="mt-1 text-xs font-semibold text-ac-text-muted">
                Títulos gamificados, selos de conquista e cabeçalhos de unidade.
              </p>
            </div>

            <div className="rounded-2xl border-2 border-ac-border bg-ac-surface p-4">
              <p className="font-mono-notation text-xs font-bold text-ac-primary">
                Nunito (500, 700, 800) · --font-sans
              </p>
              <p className="mt-2 font-sans text-base font-bold">
                &ldquo;Olhe para a casa f7! O Bispo em c4 protege a chegada da Dama.&rdquo;
              </p>
              <p className="mt-1 text-xs font-semibold text-ac-text-muted">
                Microcopy acolhedora, botões táteis e falas curtas dos tutores.
              </p>
            </div>

            <div className="rounded-2xl border-2 border-ac-border bg-ac-surface p-4">
              <p className="font-mono-notation text-xs font-bold text-ac-primary">
                JetBrains Mono (500, 700) · tabular-nums
              </p>
              <p className="font-mono-notation mt-2 text-base font-bold tabular-nums">
                1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6?? 4. Qxf7# (+M1)
              </p>
              <p className="mt-1 text-xs font-semibold text-ac-text-muted">
                Notação SAN/UCI, strings FEN, relógios e avaliações numéricas alinhadas.
              </p>
            </div>
          </div>
        </section>

        {/* 5. Setas SVG Padrão vs Okabe-Ito (Daltonismo) & Estados de Feedback */}
        <section aria-labelledby="arrows-feedback-heading" className="space-y-4">
          <div>
            <h2 id="arrows-feedback-heading" className="font-display text-2xl font-bold">
              5. Setas Táticas SVG (Padrão vs. Okabe-Ito) &amp; Estados de Feedback
            </h2>
            <p className="mt-1 text-sm font-semibold text-ac-text-muted">
              Dupla codificação obrigatória: cor semântica combinada com traço SVG (
              <code className="font-mono-notation">strokeDasharray</code>) e geometria distinta da
              ponta.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border-2 border-ac-border bg-ac-surface p-4">
            <table className="w-full min-w-[38rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-ac-border text-xs font-extrabold text-ac-text-muted">
                  <th className="py-2 pr-4">Papel Semântico</th>
                  <th className="px-4 py-2">Paleta Padrão</th>
                  <th className="px-4 py-2">Daltonismo (Okabe-Ito)</th>
                  <th className="py-2 pl-4">Traço &amp; Ponta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ac-border">
                {ARROW_ROLES.map((entry) => {
                  const standardSpec = resolveArrowVisual(entry.role, false);
                  const colorblindSpec = resolveArrowVisual(entry.role, true);
                  return (
                    <tr key={entry.role}>
                      <td className="py-3 pr-4">
                        <p className="font-display font-bold text-ac-text">{entry.title}</p>
                        <p className="font-mono-notation text-xs text-ac-text-muted">
                          alias JSON: &quot;{entry.alias}&quot;
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          <ArrowPreviewSvg idPrefix={`${entry.role}-std`} spec={standardSpec} />
                          <span className="font-mono-notation block text-xs font-bold text-ac-text-muted">
                            {standardSpec.stroke}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          <ArrowPreviewSvg idPrefix={`${entry.role}-cb`} spec={colorblindSpec} />
                          <span className="font-mono-notation block text-xs font-bold text-ac-text-muted">
                            {colorblindSpec.stroke}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pl-4">
                        <span className="font-mono-notation rounded-lg bg-ac-surface-elevated px-2 py-1 text-xs font-bold">
                          dash: {standardSpec.dashArray ?? 'none'} · {standardSpec.markerShape}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-2.5 rounded-2xl border-2 border-ac-success bg-ac-success/10 p-3.5">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-ac-success"
                aria-hidden="true"
              />
              <div>
                <p className="font-display text-sm font-bold text-ac-text">Lance Correto!</p>
                <p className="text-xs font-semibold text-ac-text-muted">
                  O Bispo em c4 sustenta a Dama em f7.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border-2 border-ac-danger bg-ac-danger/10 p-3.5">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-ac-danger"
                aria-hidden="true"
              />
              <div>
                <p className="font-display text-sm font-bold text-ac-danger-text">
                  Rei em Xeque / Erro
                </p>
                <p className="text-xs font-semibold text-ac-text-muted">
                  Proteja seu Rei ou bloqueie a diagonal atacada.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border-2 border-ac-gold bg-ac-gold/15 p-3.5">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-ac-gold" aria-hidden="true" />
              <div>
                <p className="font-display text-sm font-bold text-ac-text">Dica Tática (+15 XP)</p>
                <p className="text-xs font-semibold text-ac-text-muted">
                  Procure um salto de Cavalo atacando duas peças maiores.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border-2 border-ac-streak bg-ac-streak/15 p-3.5">
              <Flame className="mt-0.5 h-5 w-5 shrink-0 text-ac-streak" aria-hidden="true" />
              <div>
                <p className="font-display text-sm font-bold text-ac-text">Ofensiva Ativa</p>
                <p className="text-xs font-semibold text-ac-text-muted">
                  7 dias seguidos praticando tática no seu fuso local.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

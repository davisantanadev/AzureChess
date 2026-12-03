import type { Metadata } from 'next';
import { Fredoka, JetBrains_Mono, Nunito } from 'next/font/google';
import type { ReactNode } from 'react';
import { BoardThemeSync } from './_client/board-theme-sync';
import { QueryProvider } from './query-provider';
import { BoardPreferencesProvider } from '@/shared/design-system/board-preferences-context';
import { getPreferencesBootstrapScript } from '@/shared/design-system/preferences-bootstrap';
import './globals.css';

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-fredoka',
  display: 'swap',
});

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['500', '700', '800'],
  variable: '--font-nunito',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AzureChess',
  description: 'Duolingo de Xadrez — Aprenda do zero ao nível avançado em PT-BR.',
  manifest: '/manifest.webmanifest',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      data-theme="light"
      data-colorblind="false"
      suppressHydrationWarning
      className={`${fredoka.variable} ${nunito.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: getPreferencesBootstrapScript() }} />
      </head>
      <body className="min-h-dvh bg-ac-bg font-sans text-ac-text antialiased">
        <QueryProvider>
          <BoardThemeSync />
          <BoardPreferencesProvider>{children}</BoardPreferencesProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

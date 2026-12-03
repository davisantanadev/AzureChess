import type { Metadata } from 'next';
import { GamificationHudSlot } from '@/app/_client/gamification-hud-slot';
import { AppNav } from '@/shared/design-system/app-nav';
import { AccountRoot } from './_components/account-root';

export const metadata: Metadata = {
  title: 'Conta · AzureChess',
  robots: { index: false, follow: false },
};

export default function ContaPage() {
  return (
    <div className="min-h-dvh bg-ac-bg text-ac-text">
      <header className="border-b-2 border-ac-border bg-ac-surface/90">
        <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <h1 className="font-display text-2xl font-bold tracking-tight">Conta</h1>
          <AppNav />
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl px-4 py-6">
        <GamificationHudSlot className="mb-4" />
        <AccountRoot />
      </main>
    </div>
  );
}

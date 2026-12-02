import type { Metadata } from 'next';
import { loadTrailCatalog } from '@/adapters/content/fs-curriculum-repository';
import { AppNav } from '@/shared/design-system/app-nav';
import { TrailRoot } from './_components/trail-root';

export const metadata: Metadata = { title: 'Aprender · AzureChess' };

export default function AprenderPage() {
  const sections = loadTrailCatalog();
  return (
    <div className="min-h-dvh bg-ac-bg text-ac-text">
      <header className="border-b-2 border-ac-border bg-ac-surface/90">
        <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <h1 className="font-display text-2xl font-bold tracking-tight">Aprender</h1>
          <AppNav />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-6">
        <TrailRoot sections={sections} />
      </main>
    </div>
  );
}

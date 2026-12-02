import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Conta · AzureChess',
  robots: { index: false, follow: false },
};

/** Página provisória até o PR 3.5 (criar conta e salvar progresso). */
export default function ContaPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-start justify-center gap-4 px-4 py-8">
      <h1 className="font-display text-2xl font-bold tracking-tight">Conta</h1>
      <p>Em breve: criar conta e salvar progresso.</p>
      <p className="text-ac-text-muted">Por enquanto, seu avanço fica salvo neste aparelho.</p>
      <Link href="/aprender" className="font-bold underline">
        Voltar para Aprender
      </Link>
    </main>
  );
}

'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/shared/lib/cn';

const NAV_ITEMS = [
  { href: '/aprender', label: 'Aprender' },
  { href: '/ligas', label: 'Ligas' },
  { href: '/loja', label: 'Loja' },
  { href: '/', label: 'Bancada FEN' },
  { href: '/conta', label: 'Conta' },
] as const;

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Navegação global entre as áreas do app. Não é montada nas rotas do player
 * (`/aprender/licao/*`, `/aprender/nivelamento/*`), que ocupam 100dvh sem scroll.
 */
export function AppNav({ className }: { className?: string }): React.JSX.Element {
  const pathname = usePathname();
  return (
    <nav aria-label="Navegação principal" className={className}>
      <ul className="flex flex-wrap items-center gap-2">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border-2 px-3.5 font-display text-sm font-bold transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-focus-ring)]',
                  active
                    ? 'border-ac-primary bg-ac-primary/15 text-ac-text shadow-[0_3px_0_var(--ac-primary-lip)]'
                    : 'border-ac-border bg-ac-surface-elevated text-ac-text shadow-[0_3px_0_var(--ac-border)] hover:brightness-103'
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

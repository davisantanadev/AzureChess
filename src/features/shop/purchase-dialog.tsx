'use client';

import * as React from 'react';
import { Gem } from 'lucide-react';
import { JuicyButton } from '@/shared/design-system/juicy-button';

export interface PurchaseDialogProps {
  itemName: string;
  priceGems: number;
  gems: number;
  busy: boolean;
  error: string | null;
  onConfirm(): void;
  onCancel(): void;
}

function plural(gems: number): string {
  return gems === 1 ? '1 gema' : `${gems} gemas`;
}

/**
 * Confirmação de compra em `<dialog>` nativo modal: foco preso, Esc cancela, fundo inerte.
 * Mostra o preço e o saldo depois da compra; sem saldo, a confirmação fica indisponível com o motivo.
 * Montado só enquanto há compra pendente de confirmação.
 */
export function PurchaseDialog({
  itemName,
  priceGems,
  gems,
  busy,
  error,
  onConfirm,
  onCancel,
}: PurchaseDialogProps): React.JSX.Element {
  const ref = React.useRef<HTMLDialogElement>(null);
  const cancelRef = React.useRef<HTMLButtonElement>(null);
  const titleId = React.useId();
  const descId = React.useId();
  const after = gems - priceGems;
  const short = after < 0;

  React.useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    cancelRef.current?.focus();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-[min(92vw,26rem)] rounded-3xl border-2 border-ac-border bg-ac-surface-elevated p-5 text-ac-text shadow-xl backdrop:bg-black/50"
    >
      <h2 id={titleId} className="font-display text-xl font-bold">
        Comprar {itemName}?
      </h2>
      <dl id={descId} className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
        <dt className="text-ac-text-muted">Preço</dt>
        <dd className="text-right font-bold">{plural(priceGems)}</dd>
        <dt className="text-ac-text-muted">Seu saldo</dt>
        <dd className="text-right font-bold">{plural(gems)}</dd>
        <dt className="text-ac-text-muted">Saldo depois</dt>
        <dd className="text-right font-bold">{short ? 'Insuficiente' : plural(after)}</dd>
      </dl>
      {short ? (
        <p className="mt-3 text-sm font-bold text-ac-danger-text">
          Gemas insuficientes: faltam {plural(-after)}.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm font-bold text-ac-danger-text">
          {error}
        </p>
      ) : null}
      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <JuicyButton ref={cancelRef} variant="outline" onClick={onCancel} disabled={busy}>
          Cancelar
        </JuicyButton>
        <JuicyButton variant="primary" onClick={onConfirm} disabled={busy || short}>
          <Gem aria-hidden="true" className="h-5 w-5" />
          {busy ? 'Comprando…' : 'Confirmar compra'}
        </JuicyButton>
      </div>
    </dialog>
  );
}

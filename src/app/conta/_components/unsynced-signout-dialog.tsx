'use client';

import * as React from 'react';
import { JuicyButton } from '@/shared/design-system/juicy-button';

export interface UnsyncedSignOutDialogProps {
  onConfirm(): void;
  onCancel(): void;
}

/**
 * Confirmação de "Sair" quando o progresso local não pôde ser enviado (offline). `<dialog>` nativo
 * modal: foco preso, Esc cancela, fundo inerte; o foco inicial fica em "Cancelar" (ação segura).
 * Montado só enquanto há confirmação pendente.
 */
export function UnsyncedSignOutDialog({
  onConfirm,
  onCancel,
}: UnsyncedSignOutDialogProps): React.JSX.Element {
  const ref = React.useRef<HTMLDialogElement>(null);
  const cancelRef = React.useRef<HTMLButtonElement>(null);
  const titleId = React.useId();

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
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      className="m-auto w-[min(92vw,26rem)] rounded-3xl border-2 border-ac-border bg-ac-surface-elevated p-5 text-ac-text shadow-xl backdrop:bg-black/50"
    >
      <h2 id={titleId} className="font-display text-xl font-bold">
        Há progresso não salvo neste aparelho. Sair mesmo assim?
      </h2>
      <p className="mt-3 text-sm text-ac-text-muted">
        Sem conexão não conseguimos enviar seu progresso agora. Se sair, ele será apagado deste
        aparelho.
      </p>
      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <JuicyButton ref={cancelRef} variant="outline" onClick={onCancel}>
          Cancelar
        </JuicyButton>
        <JuicyButton variant="danger" onClick={onConfirm}>
          Sair mesmo assim
        </JuicyButton>
      </div>
    </dialog>
  );
}

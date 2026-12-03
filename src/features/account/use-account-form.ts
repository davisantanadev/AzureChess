import * as React from 'react';
import type { AccountFieldName, AuthActionResult } from './account-types';
import type { FieldErrors } from './validation';

/**
 * Estado comum dos formulários: valores, erros por campo, erro geral e envio. Os valores NUNCA são
 * limpos em falha (erro de rede não perde o que foi digitado); o foco vai para o 1o campo com erro.
 */
export function useAccountForm<TValues extends Partial<Record<AccountFieldName, string>>>(options: {
  initial: TValues;
  order: readonly (keyof TValues & AccountFieldName)[];
  validate: (values: TValues) => FieldErrors;
  submit: (values: TValues) => Promise<AuthActionResult>;
}) {
  const { order, validate, submit } = options;
  const [values, setValues] = React.useState<TValues>(options.initial);
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const refs = React.useRef<Partial<Record<AccountFieldName, HTMLInputElement | null>>>({});

  const focusFirst = (next: FieldErrors): void => {
    const first = order.find((field) => next[field]);
    if (first) refs.current[first]?.focus();
  };

  const setField = (field: keyof TValues & AccountFieldName) => (value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const refFor = (field: AccountFieldName) => (element: HTMLInputElement | null) => {
    refs.current[field] = element;
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pending) return;
    setFormError(null);
    const next = validate(values);
    setErrors(next);
    if (Object.keys(next).length > 0) {
      focusFirst(next);
      return;
    }
    setPending(true);
    let result: AuthActionResult;
    try {
      result = await submit(values);
    } catch {
      result = { ok: false, message: 'Não foi possível concluir agora. Tente novamente.' };
    }
    setPending(false);
    if (result.ok) return;
    if (result.field) {
      const fieldErrors: FieldErrors = { [result.field]: result.message };
      setErrors(fieldErrors);
      focusFirst(fieldErrors);
    } else {
      setFormError(result.message);
    }
  };

  return { values, errors, formError, pending, setField, refFor, onSubmit };
}

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ContaPage, { metadata } from '@/app/conta/page';

describe('/conta provisória (até o PR 3.5)', () => {
  it('é honesta, aponta para /aprender e é noindex', () => {
    render(<ContaPage />);
    expect(screen.getByText(/Em breve: criar conta e salvar progresso/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Aprender/ })).toHaveAttribute('href', '/aprender');
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});

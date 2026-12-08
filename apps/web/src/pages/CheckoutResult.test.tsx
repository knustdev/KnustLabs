import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { CheckoutCancel, CheckoutSuccess } from './CheckoutResult';

const html = (el: React.ReactElement) => renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>);

test('success page confirms receipt without promising access', () => {
  const h = html(<CheckoutSuccess />);
  expect(h).toContain('Pagamento recebido');
  expect(h).toContain('confirmando');
  expect(h).not.toMatch(/acesso liberado|bem-vindo|baixar/i);
});

test('cancel page says no charge was made', () => {
  expect(html(<CheckoutCancel />)).toContain('Nenhuma cobrança');
});

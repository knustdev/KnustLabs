import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { Checkout } from './Checkout';

const at = (url: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}>
      <Checkout />
    </MemoryRouter>,
  );

test('annual plan shows the promotion and the 700 total', () => {
  const h = at('/checkout?plano=anual');
  expect(h).toMatch(/700,00/);
  expect(h).toMatch(/838,80/);
  expect(h).toMatch(/138,80/);
  expect(h).toContain('Promoção anual');
});

test('lifetime plan has no promotion line', () => {
  const h = at('/checkout?plano=vitalicio');
  expect(h).toMatch(/170,00/);
  expect(h).not.toContain('Promoção anual');
});

test('unknown plan falls back to annual and pay stays blocked until terms are accepted', () => {
  const h = at('/checkout?plano=xyz');
  expect(h).toContain('Plano Anual');
  expect(h).toContain('Aceite os termos para continuar');
  expect(h).toMatch(/<button[^>]*disabled[^>]*>/);
});

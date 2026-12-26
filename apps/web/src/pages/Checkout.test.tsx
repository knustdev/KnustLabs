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

test('annual plan shows the 12 x monthly price and no promotion', () => {
  const h = at('/checkout?plano=anual');
  expect(h).toMatch(/598,80/);
  expect(h).not.toContain('Promoção anual');
  expect(h).not.toMatch(/838,80|138,80/);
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

test('purchase triggers are derived from plan data, not invented', () => {
  const life = at('/checkout?plano=vitalicio');
  expect(life).toMatch(/menos de 4 meses do plano Mensal/);
  expect(life).toMatch(/428,80 a menos que o plano Anual/);
  expect(life.match(/Menor custo no primeiro ano/g)).toHaveLength(1);
  expect(life).toContain('Comprar Vitalício');
  expect(at('/checkout?plano=anual')).toMatch(/Equivale a R\$\s49,90 por mês/);
  expect(life).not.toMatch(/últimas vagas|expira|restam|%\s*off/i);
});

test('the per-month note sits outside the definition list', () => {
  const h = at('/checkout?plano=anual');
  expect(h).toContain('class="co-note"');
  expect(h.indexOf('class="co-note"')).toBeGreaterThan(h.indexOf('</dl>'));
});

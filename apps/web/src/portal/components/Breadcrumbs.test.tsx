import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { Breadcrumbs, buildCrumbs, humanizeSlug } from './Breadcrumbs';

const labels = (p: string) => buildCrumbs(p).map((c) => c.label);

test('crumbs per route', () => {
  expect(labels('/conta')).toEqual(['Início', 'Conta']);
  expect(labels('/conta/')).toEqual(['Início', 'Conta']);
  expect(labels('/conta/downloads')).toEqual(['Início', 'Conta', 'Downloads']);
  expect(labels('/conta/assinatura')).toEqual(['Início', 'Conta', 'Assinatura e cobrança']);
  expect(labels('/conta/tutoriais/primeiros-passos')).toEqual(['Início', 'Conta', 'Tutoriais', 'Primeiros passos']);
});

test('humanizeSlug tolerates malformed encoding', () => {
  expect(humanizeSlug('a-b_c')).toBe('A b c');
  expect(humanizeSlug('%E0%A4%A')).toBe('%E0%A4%A');
});

test('last crumb is current page and not a link', () => {
  const h = renderToStaticMarkup(
    <MemoryRouter>
      <Breadcrumbs pathname="/conta/suporte" />
    </MemoryRouter>,
  );
  expect(h.match(/aria-current="page"/g)).toHaveLength(1);
  expect(h).toContain('<span aria-current="page">Suporte</span>');
  expect(h).toContain('href="/conta"');
});

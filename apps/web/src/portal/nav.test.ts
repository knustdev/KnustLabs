import { expect, test } from 'vitest';
import { PORTAL_NAV, PORTAL_SEARCH_CATALOG } from './nav';

test('nav has 10 items in order with unique routes', () => {
  expect(PORTAL_NAV.map((n) => n.to)).toEqual([
    '/conta',
    '/conta/produto',
    '/conta/downloads',
    '/conta/instalacao',
    '/conta/tutoriais',
    '/conta/assistente',
    '/conta/licenca',
    '/conta/assinatura',
    '/conta/suporte',
    '/conta/configuracoes',
  ]);
  expect(new Set(PORTAL_NAV.map((n) => n.to)).size).toBe(10);
});

test('search catalog only targets routes that exist in the nav', () => {
  const routes = new Set(PORTAL_NAV.map((n) => n.to));
  for (const e of PORTAL_SEARCH_CATALOG) expect(routes.has(e.to)).toBe(true);
});

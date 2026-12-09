import { expect, test } from 'vitest';
import { PORTAL_NAV, PORTAL_SEARCH_CATALOG } from './nav';
import { TUTORIALS } from './content/tutorials';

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

test('search catalog has no duplicate label and target pairs', () => {
  const keys = PORTAL_SEARCH_CATALOG.map((e) => `${e.label}|${e.to}`);
  expect(new Set(keys).size).toBe(keys.length);
  const labels = PORTAL_SEARCH_CATALOG.map((e) => e.label);
  expect(new Set(labels).size).toBe(labels.length);
});

test('search catalog targets are under /conta and exist as nav or tutorial routes', () => {
  const routes = new Set([...PORTAL_NAV.map((n) => n.to), ...TUTORIALS.map((t) => `/conta/tutoriais/${t.slug}`)]);
  for (const e of PORTAL_SEARCH_CATALOG) {
    expect(e.to.startsWith('/conta')).toBe(true);
    expect(routes.has(e.to)).toBe(true);
  }
});

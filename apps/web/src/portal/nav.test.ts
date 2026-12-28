import { expect, test } from 'vitest';
import { PORTAL_NAV, PORTAL_NAV_GROUPS, PORTAL_SEARCH_CATALOG } from './nav';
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
    expect(routes.has(e.to.split('#')[0]!)).toBe(true);
  }
});

test('nav groups cover every route once, in order', () => {
  expect(PORTAL_NAV_GROUPS.map((g) => g.title)).toEqual(['Principal', 'Conteúdo e aprendizado', 'Conta e licenciamento', 'Suporte', 'Configurações']);
  const grouped = PORTAL_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.to));
  expect(grouped).toEqual(PORTAL_NAV.map((n) => n.to));
});

test('search catalog exposes the real sections of product, downloads, tutorials and settings', () => {
  const labels = PORTAL_SEARCH_CATALOG.map((e) => e.label);
  for (const label of ['Integrações e ferramentas', 'Sistemas operacionais', 'Arquivo principal', 'Instalação e configuração', 'Recursos adicionais', 'Comece por aqui', 'Solução de problemas', 'Sessões ativas']) {
    expect(labels).toContain(label);
  }
});
test('search catalog: history and limits are anchors, unfinished settings stay hidden', () => {
  const byLabel = new Map(PORTAL_SEARCH_CATALOG.map((e) => [e.label, e.to]));
  expect(byLabel.get('Histórico de pagamentos')).toBe('/conta/assinatura#pay-history');
  expect(byLabel.get('Limites de utilização')).toBe('/conta/licenca#license-activations');
  expect(byLabel.has('Preferências')).toBe(false);
  expect(byLabel.has('Notificações')).toBe(false);
});

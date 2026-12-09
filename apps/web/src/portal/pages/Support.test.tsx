import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { FAQ, FaqBody, Support, filterFaq } from './Support';

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <Support />
    </MemoryRouter>,
  );

// Páginas internas reais (main.tsx). Qualquer href fora daqui é link quebrado.
const ROUTES = [
  '/conta',
  '/conta/produto',
  '/conta/downloads',
  '/conta/instalacao',
  '/conta/assistente',
  '/conta/tutoriais',
  '/conta/licenca',
  '/conta/assinatura',
  '/conta/suporte',
  '/conta/configuracoes',
  '/termos',
  '/privacidade',
  '/cancelamento',
  '/reembolso',
];

describe('Support', () => {
  it('says the contact channel is not defined yet, invents none', () => {
    const h = render();
    expect(h).toContain('Canal de contato ainda não definido');
    expect(h).not.toMatch(/mailto:|@[a-z0-9-]+\.[a-z]{2,}/i);
  });

  it('answers FAQ only with product facts', () => {
    const h = render();
    expect(h).toContain('5 cópias por dia');
    expect(h).toContain('confirmação do pagamento');
    expect(h).toContain('href="/conta/instalacao"');
  });

  it('shows honest "soon" card for tickets and links to the assistant', () => {
    const h = render();
    expect(h).toContain('Chamados em breve');
    expect(h).toContain('href="/conta/assistente"');
    expect(h).toContain('Abrir chamado');
    expect(h).toContain('Meus chamados e histórico');
  });

  it('renders no form, textarea or select, and only a search input', () => {
    // O AssistantDock (último filho) tem o chat; a checagem vale só para a página.
    const page = render().split('<div class="ad">')[0] ?? '';
    expect(page).not.toMatch(/<form|<textarea|<select/);
    const inputs = page.match(/<input[^>]*>/g) ?? [];
    expect(inputs).toHaveLength(1);
    expect(inputs[0]).toContain('type="search"');
  });

  it('links only to real internal routes and covers every help category', () => {
    const page = render().split('<div class="ad">')[0] ?? '';
    const hrefs = [...page.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) expect(ROUTES).toContain(href);
    for (const route of ['/conta/instalacao', '/conta/downloads', '/conta/licenca', '/conta/assinatura', '/conta/assistente', '/conta/configuracoes']) {
      expect(hrefs).toContain(route);
    }
  });

  it('links to existing support documents', () => {
    const h = render();
    expect(h).toContain('href="/termos"');
    expect(h).toContain('href="/reembolso"');
  });

  it('renders no inline style attribute (CSP style-src self)', () => {
    expect(render()).not.toMatch(/ style="/);
  });

  it('says status indicators are unavailable instead of inventing them', () => {
    expect(render()).toContain('Ainda não há indicadores de status disponíveis');
  });
});

describe('filterFaq', () => {
  it('returns every entry for an empty query', () => {
    expect(filterFaq('   ', FAQ)).toEqual(FAQ);
  });

  it('matches question or answer, ignoring case and accents', () => {
    const found = filterFaq('COPIAS', FAQ);
    expect(found.map((i) => i.id)).toEqual(['copias']);
    expect(filterFaq('instalacao', FAQ).map((i) => i.id)).toEqual(['instalar']);
  });

  it('requires every word of the query to match', () => {
    expect(filterFaq('cópias pagamento', FAQ)).toEqual([]);
    expect(filterFaq('cópias dia', FAQ).map((i) => i.id)).toEqual(['copias']);
  });
});

describe('FaqBody', () => {
  it('shows an empty state when no question matches', () => {
    const h = renderToStaticMarkup(<FaqBody query="xyzzy" />);
    expect(h).toContain('Nenhuma pergunta encontrada');
    expect(h).not.toContain('<details');
  });
});

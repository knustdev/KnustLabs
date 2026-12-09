import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PageHeader } from './PageHeader';

const render = (props: Parameters<typeof PageHeader>[0]) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <PageHeader {...props} />
    </MemoryRouter>,
  );

describe('PageHeader', () => {
  it('renders the title as h1 and the description', () => {
    const h = render({ title: 'Minha conta', description: 'Dados e assinatura.' });
    expect(h).toMatch(/<h1[^>]*>Minha conta<\/h1>/);
    expect(h).toContain('Dados e assinatura.');
  });

  it('renders a labelled breadcrumb with the last item as current page, not a link', () => {
    const h = render({
      title: 'Assinatura',
      breadcrumb: [{ label: 'Portal', to: '/portal' }, { label: 'Assinatura' }],
    });
    expect(h).toContain('aria-label="Trilha de navegação"');
    expect(h).toContain('href="/portal"');
    expect(h).toContain('aria-current="page"');
    expect(h).not.toMatch(/<a[^>]*>Assinatura<\/a>/);
  });

  it('omits the breadcrumb nav when none is given', () => {
    expect(render({ title: 'Início' })).not.toContain('<nav');
  });

  it('renders optional context and actions slots before children', () => {
    const h = render({ title: 'T', context: <em>ctx</em>, actions: <button type="button">Ir</button>, children: <p>kid</p> });
    expect(h.indexOf('kp-page-context')).toBeLessThan(h.indexOf('kp-page-actions'));
    expect(h.indexOf('kp-page-actions')).toBeLessThan(h.indexOf('kid'));
    expect(render({ title: 'T' })).not.toContain('kp-page-context');
  });
});

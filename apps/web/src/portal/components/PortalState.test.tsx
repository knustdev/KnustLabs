import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PortalState } from './PortalState';

describe('PortalState', () => {
  it('loading announces a busy status region and renders a skeleton', () => {
    const h = renderToStaticMarkup(<PortalState variant="loading" title="Carregando" />);
    expect(h).toContain('role="status"');
    expect(h).toContain('aria-busy="true"');
    expect(h).toContain('pt-skeleton');
    expect(h).not.toContain('role="alert"');
  });

  it('error uses the alert role', () => {
    const h = renderToStaticMarkup(<PortalState variant="error" title="Falha ao carregar" />);
    expect(h).toContain('role="alert"');
    expect(h).toContain('Falha ao carregar');
    expect(h).not.toContain('aria-busy');
  });

  it('empty and unavailable have no live region role', () => {
    for (const variant of ['empty', 'unavailable'] as const) {
      const h = renderToStaticMarkup(<PortalState variant={variant} title="Nada aqui" />);
      expect(h).not.toMatch(/role="(status|alert)"/);
      expect(h).not.toContain('pt-skeleton');
    }
  });

  it('renders children and the optional action', () => {
    const h = renderToStaticMarkup(
      <PortalState variant="empty" title="Sem itens" action={<a href="/portal">Voltar</a>}>
        <p>Texto de apoio</p>
      </PortalState>,
    );
    expect(h).toContain('Texto de apoio');
    expect(h).toContain('href="/portal"');
  });
});

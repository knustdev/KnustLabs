import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders title only', () => {
    const h = renderToStaticMarkup(<EmptyState title="Nada aqui" />);
    expect(h).toContain('Nada aqui');
    expect(h).not.toContain('ui-empty-text');
  });
  it('renders description and action', () => {
    const h = renderToStaticMarkup(<EmptyState title="t" description="d" action={<a href="/x">Ir</a>} />);
    expect(h).toContain('<p class="ui-empty-text">d</p>');
    expect(h).toContain('<a href="/x">Ir</a>');
  });
});

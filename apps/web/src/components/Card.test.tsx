import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Card } from './Card';

describe('Card', () => {
  it('defaults to a div card', () => {
    expect(renderToStaticMarkup(<Card>x</Card>)).toBe('<div class="ui-card">x</div>');
  });
  it('supports element, panel and flush', () => {
    const h = renderToStaticMarkup(<Card as="article" variant="panel" flush aria-label="a">x</Card>);
    expect(h).toContain('<article');
    expect(h).toContain('ui-card--panel');
    expect(h).toContain('ui-card--flush');
    expect(h).toContain('aria-label="a"');
  });
});

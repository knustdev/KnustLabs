import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Badge } from './Badge';

describe('Badge', () => {
  it('neutral has no tone modifier and keeps its text', () => {
    const h = renderToStaticMarkup(<Badge>Rascunho</Badge>);
    expect(h).toContain('ui-badge');
    expect(h).not.toContain('ui-badge--');
    expect(h).toContain('Rascunho');
  });
  it.each(['signal', 'success', 'warning', 'danger'] as const)('tone %s', (tone) => {
    expect(renderToStaticMarkup(<Badge tone={tone}>x</Badge>)).toContain(`ui-badge--${tone}`);
  });
});

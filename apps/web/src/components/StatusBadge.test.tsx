import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge', () => {
  it('keeps the existing labels for disponivel and planejado', () => {
    expect(renderToStaticMarkup(<StatusBadge status="disponivel" />)).toContain('Disponível');
    expect(renderToStaticMarkup(<StatusBadge status="planejado" />)).toContain('Em desenvolvimento');
  });

  it('em-breve shows a neutral Em breve label', () => {
    const h = renderToStaticMarkup(<StatusBadge status="em-breve" />);
    expect(h).toContain('Em breve');
    expect(h).not.toContain('Disponível<');
    expect(h).not.toContain('k-badge-ok');
  });
});

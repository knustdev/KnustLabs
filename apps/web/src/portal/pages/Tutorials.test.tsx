import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Tutorials } from './Tutorials';

describe('Tutorials', () => {
  it('shows the learning center title and description', () => {
    const h = renderToStaticMarkup(<Tutorials />);
    expect(h).toContain('Central de aprendizagem');
    expect(h).toContain('Aprenda a configurar seu ambiente e aproveite todos os recursos do Knust AI Setup.');
  });

  it('shows the empty state without invented tutorials or categories', () => {
    const h = renderToStaticMarkup(<Tutorials />);
    expect(h).toContain('Nenhum tutorial publicado ainda');
    expect(h).not.toMatch(/categoria|<article|<li/i);
  });
});

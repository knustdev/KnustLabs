import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LabsStory } from './LabsStory';

describe('LabsStory SSR', () => {
  const html = renderToStaticMarkup(<MemoryRouter><LabsStory /></MemoryRouter>);
  it('renders the hero h1 and no opening layer or opening flag before the browser decides', () => {
    expect(html).toContain('<h1');
    expect(html).toContain('id="labs-titulo"');
    expect(html).not.toContain('lb-opening');
    expect(html).not.toContain('data-opening');
    expect(html).not.toContain('Pular abertura');
  });
});

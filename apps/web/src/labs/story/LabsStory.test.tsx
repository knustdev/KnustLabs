import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LABS_OPENING } from '../../content/labs';
import { LabsHero } from '../LabsHero';
import { LabsStory } from './LabsStory';

describe('LabsStory SSR', () => {
  const html = renderToStaticMarkup(<MemoryRouter><LabsStory /></MemoryRouter>);
  it('renders the hero h1 and no separate opening screen', () => {
    expect(html).toContain('<h1');
    expect(html).toContain('id="labs-titulo"');
    expect(html).not.toContain('lb-opening');
    expect(html).not.toContain('data-opening');
    expect(html).not.toContain('Pular abertura');
  });
});

describe('opening phrase while paused', () => {
  const css = readFileSync(new URL('./story.css', import.meta.url), 'utf8');

  it('has a copy in the document flow, shown only when motion is paused', () => {
    const html = renderToStaticMarkup(<MemoryRouter><LabsHero /></MemoryRouter>);
    expect(html).toContain(`<p class="lb-story-still">${LABS_OPENING}</p>`);
    expect(css).toContain('.lb-story-still { display: none;');
    expect(css).toContain("html[data-motion='paused'] .lb-story-still { display: block; }");
  });
});

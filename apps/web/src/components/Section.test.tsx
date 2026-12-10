import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Divider, Ruler } from './Ruler';
import { Section } from './Section';

describe('Section', () => {
  it('renders the padded index in mono and labels the region with it', () => {
    const h = renderToStaticMarkup(<Section index={2} label="Produto">corpo</Section>);
    expect(h).toContain('§02 / PRODUTO');
    expect(h).toMatch(/<section[^>]*aria-labelledby="([^"]+)"/);
    const id = /aria-labelledby="([^"]+)"/.exec(h)?.[1];
    expect(h).toContain(`id="${id}"`);
    expect(h).toContain('corpo');
  });

  it('upper-cases accented labels', () => {
    expect(renderToStaticMarkup(<Section index={11} label="Preço">x</Section>)).toContain('§11 / PREÇO');
  });
});

describe('Ruler / Divider', () => {
  it('ruler is decorative', () => {
    expect(renderToStaticMarkup(<Ruler />)).toContain('aria-hidden="true"');
  });
  it('divider is an hr', () => {
    expect(renderToStaticMarkup(<Divider />)).toContain('<hr class="ui-divider"');
  });
});

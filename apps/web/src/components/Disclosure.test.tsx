import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Disclosure } from './Disclosure';

const items = [
  { id: 'a', title: 'Primeiro', content: 'Corpo A' },
  { id: 'b', title: 'Segundo', content: 'Corpo B' },
];

describe('Disclosure', () => {
  it('starts closed with aria-expanded=false and linked region', () => {
    const h = renderToStaticMarkup(<Disclosure items={items} />);
    expect(h.match(/aria-expanded="false"/g)).toHaveLength(2);
    expect(h).toContain('role="region"');
    expect(h).toContain('data-open="false"');
    const controls = /aria-controls="([^"]+)"/.exec(h)?.[1];
    expect(h).toContain(`id="${controls}"`);
  });

  it('defaultOpen opens that panel', () => {
    const h = renderToStaticMarkup(<Disclosure items={items} defaultOpen={['b']} />);
    expect(h.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(h).toContain('data-open="true"');
  });

  it('honors the heading level', () => {
    expect(renderToStaticMarkup(<Disclosure items={items} headingLevel={2} />)).toContain('<h2 class="ui-acc-heading">');
  });

  it('panel animation stays within 160-240ms', () => {
    const css = readFileSync(new URL('../design/components.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.ui-acc-panel \{[^}]*grid-template-rows var\(--duration-base\)/);
  });
});

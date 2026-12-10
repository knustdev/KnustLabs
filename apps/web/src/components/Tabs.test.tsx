import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Tabs } from './Tabs';

const tabs = [
  { id: 'a', label: 'Resumo', content: 'Corpo A' },
  { id: 'b', label: 'Faturas', content: 'Corpo B' },
];

describe('Tabs', () => {
  it('has tablist, tabs and panels with linked ids', () => {
    const h = renderToStaticMarkup(<Tabs tabs={tabs} label="Conta" />);
    expect(h).toContain('role="tablist"');
    expect(h).toContain('aria-label="Conta"');
    expect(h.match(/role="tab"/g)).toHaveLength(2);
    expect(h.match(/role="tabpanel"/g)).toHaveLength(2);
    const panel = /aria-controls="([^"]+)"/.exec(h)?.[1];
    expect(h).toContain(`id="${panel}"`);
  });

  it('selects the first tab by default with roving tabindex', () => {
    const h = renderToStaticMarkup(<Tabs tabs={tabs} label="x" />);
    expect(h.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(h.match(/tabindex="0"[^>]*class="ui-tab"/g)).toHaveLength(1);
    expect(h.match(/tabindex="-1"/g)).toHaveLength(1);
    expect(h.match(/ hidden=""/g)).toHaveLength(1);
  });

  it('defaultId selects another tab; unknown id falls back to first', () => {
    expect(renderToStaticMarkup(<Tabs tabs={tabs} label="x" defaultId="b" />)).toMatch(/id="[^"]*-tab-b"[^>]*aria-selected="true"/);
    expect(renderToStaticMarkup(<Tabs tabs={tabs} label="x" defaultId="zz" />)).toMatch(/id="[^"]*-tab-a"[^>]*aria-selected="true"/);
  });
});

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ExploreSetup } from './ExploreSetup';

describe('package explorer', () => {
  it('starts on the agents example with an accessible tablist of three tabs', () => {
    const html = renderToStaticMarkup(createElement(ExploreSetup));
    expect(html).toContain('role="tablist"');
    expect(html.match(/role="tab"/g)).toHaveLength(3);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html.match(/tabindex="-1"/g)).toHaveLength(2);
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain('~/.claude/agents/');
  });
});

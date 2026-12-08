import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Skeleton } from './Skeleton';

describe('Skeleton', () => {
  it('is a busy status with a label and hidden bars', () => {
    const h = renderToStaticMarkup(<Skeleton lines={3} />);
    expect(h).toContain('role="status"');
    expect(h).toContain('aria-busy="true"');
    expect(h).toContain('Carregando');
    expect(h.match(/ui-skel-bar/g)).toHaveLength(3);
    expect(h.match(/aria-hidden="true"/g)).toHaveLength(3);
  });
  it('clamps lines to at least one and supports block', () => {
    const h = renderToStaticMarkup(<Skeleton lines={0} block />);
    expect(h.match(/ui-skel-bar/g)).toHaveLength(1);
    expect(h).toContain('ui-skel--block');
  });
  it('animates only when motion is allowed', () => {
    const css = readFileSync(new URL('../design/components.css', import.meta.url), 'utf8');
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*\.ui-skel-bar \{ animation:/);
    expect(css.match(/ui-skel \d+ms[^;]*infinite/g)).toHaveLength(1);
  });
});

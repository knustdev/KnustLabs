import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GlobeFallback } from './GlobeFallback';
import { GlobeStage } from './GlobeStage';

describe('GlobeStage', () => {
  const html = renderToStaticMarkup(<GlobeStage />);
  it('renders the visible fallback and no canvas before the scene runs', () => {
    expect(html).toContain('lp-globe-fallback');
    expect(html).not.toContain('is-hidden');
    expect(html).not.toContain('<canvas');
  });
  it('does not use the reserved hero-visual id', () => {
    expect(html).not.toContain('hero-visual');
  });
});

describe('GlobeFallback', () => {
  it('is aria-hidden with 3 orbits and many dots, and supports a hidden state', () => {
    const html = renderToStaticMarkup(<GlobeFallback />);
    expect(html).toContain('aria-hidden="true"');
    expect(html.match(/<ellipse[^>]*stroke="#690D19" stroke-width="0.8"/g)).toHaveLength(3);
    expect(html.match(/<circle/g)!.length).toBeGreaterThan(50);
    expect(renderToStaticMarkup(<GlobeFallback hidden />)).toContain('is-hidden');
  });
});

describe('globe sources obey CSP and id rules', () => {
  const files = ['GlobeStage.tsx', 'GlobeFallback.tsx', 'globeScene.ts', 'globe.css'];
  // CSP-hostile patterns are covered globally by lib/csp.test.ts; these are globe-specific.
  const forbidden = ['hero-visual', ':root', 'precision mediump'];
  for (const f of files) {
    it(`${f} has no forbidden constructs`, () => {
      const src = readFileSync(new URL(f, import.meta.url), 'utf8');
      for (const bad of forbidden) expect(src).not.toContain(bad);
    });
  }
});

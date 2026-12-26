import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { backdropPixelRatio, shouldAnimate, ShaderBackdrop } from './ShaderBackdrop';

describe('backdropPixelRatio', () => {
  it('caps the device pixel ratio at 1.5 and never goes below 1', () => {
    expect(backdropPixelRatio(1)).toBe(1);
    expect(backdropPixelRatio(1.25)).toBe(1.25);
    expect(backdropPixelRatio(2)).toBe(1.5);
    expect(backdropPixelRatio(3)).toBe(1.5);
    expect(backdropPixelRatio(0)).toBe(1);
    expect(backdropPixelRatio(Number.NaN)).toBe(1);
  });
});

describe('shouldAnimate', () => {
  it('runs only while in view, not paused and not hidden', () => {
    expect(shouldAnimate({ inView: true, paused: false, hidden: false })).toBe(true);
    expect(shouldAnimate({ inView: false, paused: false, hidden: false })).toBe(false);
    expect(shouldAnimate({ inView: true, paused: true, hidden: false })).toBe(false);
    expect(shouldAnimate({ inView: true, paused: false, hidden: true })).toBe(false);
  });
});

describe('ShaderBackdrop markup', () => {
  it('renders a decorative host with the CSS fallback class and no inline style (CSP)', () => {
    const html = renderToStaticMarkup(<ShaderBackdrop />);
    expect(html).toBe('<div class="lb-backdrop" aria-hidden="true"></div>');
    expect(html).not.toContain('style');
    expect(html).not.toContain('<canvas');
  });
});

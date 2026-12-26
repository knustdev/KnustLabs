import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { backdropPixelRatio, frameDue, shouldAnimate, ShaderBackdrop } from './ShaderBackdrop';

describe('backdrop cost', () => {
  it('always draws at device pixel ratio 1: the backdrop is soft, so density only costs time', () => {
    for (const dpr of [0, 1, 1.25, 2, 3, Number.NaN]) expect(backdropPixelRatio(dpr)).toBe(1);
  });

  it('draws at most about 30 times a second', () => {
    expect(frameDue(1000, 1000 - 16.7)).toBe(false);
    expect(frameDue(1000, 1000 - 33.4)).toBe(true);
    expect(frameDue(1000, -Infinity)).toBe(true);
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

describe('ShaderBackdrop release and clock', () => {
  const src = readFileSync(new URL('./ShaderBackdrop.tsx', import.meta.url), 'utf8');

  it('releases the context when the shaders fail', () => {
    expect(src).toMatch(/if \(!program\) \{\s*release\(gl\);\s*return;/);
  });

  it('only the animation loop advances the time, so a resize while paused keeps the frame', () => {
    expect(src.match(/\btime = /g)).toHaveLength(2);
    expect(src).toContain('gl.uniform1f(timeLoc, time);');
  });
});

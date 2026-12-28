import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { advanceClock, backdropPixelRatio, canvasRatio, frameDue, hexToRgb, shouldAnimate, ShaderBackdrop } from './ShaderBackdrop';

describe('backdrop cost', () => {
  it('always draws at device pixel ratio 1: the backdrop is soft, so density only costs time', () => {
    for (const dpr of [0, 1, 1.25, 2, 3, Number.NaN]) expect(backdropPixelRatio(dpr)).toBe(1);
  });

  it('caps the canvas width, keeping the scale up to the cap', () => {
    expect(canvasRatio(1920, 0.5, 960)).toBe(0.5);
    expect(canvasRatio(390, 0.5, 960)).toBe(0.5);
    expect(Math.round(3840 * canvasRatio(3840, 0.5, 960))).toBe(960);
    expect(canvasRatio(3840, 0.5)).toBe(0.5);
    expect(canvasRatio(0, 0.5, 960)).toBe(0.5);
  });

  it('adds only the time spent running, so resuming does not jump', () => {
    expect(advanceClock(0, 5000, -Infinity)).toBe(0);
    expect(advanceClock(2, 5033, 5000)).toBeCloseTo(2.033);
    // Stopped since 5033: the first frame back adds nothing, whatever the clock on the wall says.
    expect(advanceClock(2.033, 90000, -Infinity)).toBe(2.033);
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

describe('site backdrop', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

  it('reads token colors in both hex forms the built CSS may carry', () => {
    expect(hexToRgb(' #fff ')).toEqual([1, 1, 1]);
    expect(hexToRgb('#ECD5DB').map((v) => Math.round(v * 255))).toEqual([236, 213, 219]);
  });

  it('uses high precision and only token colors', () => {
    const site = read('../labs/SiteBackdrop.tsx');
    expect(site).toContain('precision highp float;');
    expect(site).not.toContain('mediump');
    expect(site).not.toMatch(/#[0-9a-f]{3,6}\b|vec3\(\s*\d/i);
  });

  it('draws the code as 3x5 bitmaps, three bits a row from the top', () => {
    const drawn = [...read('../labs/SiteBackdrop.tsx').matchAll(/(\d+)\.0; \/\/ (\S)$/gm)].map(([, bits, char]) => [
      char,
      Number(bits).toString(2).padStart(15, '0').replace(/0/g, '.').replace(/1/g, '#').match(/.{3}/g)!.join(' '),
    ]);
    expect(Object.fromEntries(drawn)).toEqual({
      '0': '### #.# #.# #.# ###',
      '1': '.#. ##. .#. .#. ###',
      '4': '#.# #.# ### ..# ..#',
      '7': '### ..# ..# ..# ..#',
      '{': '.## .#. ##. .#. .##',
      '}': '##. .#. .## .#. ##.',
      '<': '..# .#. #.. .#. ..#',
      '>': '#.. .#. ..# .#. #..',
      '/': '..# ..# .#. #.. #..',
      ';': '... .#. ... .#. #..',
      '=': '... ### ... ### ...',
      '(': '..# .#. .#. .#. ..#',
      ')': '#.. .#. .#. .#. #..',
      '[': '.## .#. .#. .#. .##',
      ']': '##. .#. .#. .#. ##.',
      '*': '... #.# .#. #.# ...',
    });
  });

  it('stays cheap without a GPU: no loops, half resolution, a clock that wraps seamlessly', () => {
    const site = read('../labs/SiteBackdrop.tsx');
    expect(site).not.toMatch(/\b(for|while)\s*\(/);
    expect(site).toContain('scale={0.5}');
    expect(site).toContain('maxWidth={960}');
    expect(site).toContain('mod(u_time, 3600.0)');
    // Whole loops per hour in every column, so the wrap of the clock moves nothing.
    expect(site).toContain('t * loops / 3600.0');
  });

  it('keeps body text at 4.5:1 on the darkest tint it can draw', () => {
    const light = /html:has\(\.labs-home > main\) \{([^}]*)\}/.exec(read('../design/tokens.css'))![1]!;
    const lum = (name: string) => {
      const [r, g, b] = hexToRgb(new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(light)![1]!).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    for (const tint of ['--lb-bg', '--lb-backdrop-soft', '--lb-backdrop-deep']) {
      for (const text of ['--lb-ink', '--lb-muted', '--lb-coral']) expect((lum(tint) + 0.05) / (lum(text) + 0.05), `${text} on ${tint}`).toBeGreaterThanOrEqual(4.5);
    }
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
    // Stopping forgets the last frame.
    expect(src).toMatch(/if \(!running\(\)\) \{[^}]*drawnAt = -Infinity;/);
  });
});

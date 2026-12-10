import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
const decl = (name: string) => new RegExp(String.raw`${name}:\s*([^;]+);`).exec(css)?.[1]?.trim();

const required = [
  '--bg', '--surface', '--surface-2', '--ink', '--muted', '--line', '--signal', '--signal-deep', '--signal-soft',
  '--success', '--warning', '--danger', '--font-ui', '--font-code',
  '--text-12', '--text-14', '--text-16', '--text-18', '--text-24', '--text-32', '--text-48', '--text-64',
  '--weight-regular', '--weight-strong', '--tracking-tight', '--tracking-wide',
  '--space-1', '--space-2', '--space-4', '--space-8', '--space-16', '--space-24', '--space-32',
  '--radius-1', '--radius-2', '--radius-3', '--shadow-1', '--z-content', '--z-header', '--z-modal',
  '--duration-fast', '--duration-base', '--ease',
  '--font-display', '--accent-ink', '--weight-medium', '--leading-snug', '--radius-4', '--radius-pill',
  '--shadow-2', '--shadow-3', '--duration-press', '--duration-slow', '--duration-reveal',
  '--ease-out', '--ease-in-out', '--ease-drawer', '--grid-max', '--grid-margin', '--grid-gutter',
];

function hsl(hex: string) {
  const ch = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255;
  const r = ch(1);
  const g = ch(3);
  const b = ch(5);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: d, l: (max + min) / 2 };
}

describe('design tokens', () => {
  it('accent ink is near black', () => {
    expect(hsl(decl('--accent-ink') ?? '#ffffff').l).toBeLessThan(0.1);
  });

  it.each(required)('defines %s', (name) => {
    expect(decl(name)).toBeTruthy();
  });

  it('uses the agreed values', () => {
    expect(decl('--bg')).toBe('#ffffff');
    expect(decl('--signal')).toBe('#721c2d');
    expect(decl('--weight-regular')).toBe('450');
    expect(decl('--grid-max')).toBe('80rem');
    expect(decl('--duration-fast')).toBe('160ms');
    expect(decl('--duration-base')).toBe('240ms');
  });

  it('has no pink, magenta or purple colors', () => {
    for (const hex of css.match(/#[0-9a-f]{6}\b/gi) ?? []) {
      const { h, s } = hsl(hex.toLowerCase());
      // Wine (signal) sits at ~350deg; purple/magenta/pink hues are 260-335deg.
      if (s > 0.1) expect(h < 260 || h > 335, hex).toBe(true);
    }
  });

  it('keeps light backgrounds', () => {
    for (const name of ['--bg', '--surface', '--surface-2']) {
      expect(hsl(decl(name) as string).l, name).toBeGreaterThan(0.9);
    }
  });
});

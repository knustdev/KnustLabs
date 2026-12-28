import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const src = fileURLToPath(new URL('..', import.meta.url));
const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
const uiCss = readFileSync(new URL('../../../../packages/ui/src/tokens.css', import.meta.url), 'utf8');
const decl = (name: string) => new RegExp(String.raw`${name}:\s*([^;]+);`).exec(css)?.[1]?.trim();
const declAll = (name: string) => [...css.matchAll(new RegExp(String.raw`${name}:\s*([^;]+);`, 'g'))].map((m) => m[1]!.trim());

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

/** Official dark palette (Fatia 2). Values are exact; `--surface` and `--danger` live in the scoped dark theme. */
const palette: Record<string, string> = {
  '--ink-950': '#080808', '--ink-900': '#0D0A0B', '--surface': '#151012', '--surface-raised': '#21171B', '--border': '#302329',
  '--wine-700': '#570D20', '--wine-600': '#74162F', '--wine-500': '#922440', '--offwhite': '#F5F1EB', '--text-muted': '#A8A0A2',
};
/** Knust Labs home palette (scope `.labs-home`). Values are exact. */
const labsPalette: Record<string, string> = {
  '--lb-bg': '#080708', '--lb-surface': '#100C0E', '--lb-raised': '#191417', '--lb-wine-700': '#641D35',
  '--lb-wine-500': '#8E2947', '--lb-coral': '#F08085', '--lb-ink': '#F5F1F2', '--lb-muted': '#A59A9E',
};
const stateTones =['--ok', '--warn', '--danger', '--info', '--border-strong'];
const typeRoles = ['display', 'page', 'section', 'card', 'body', 'desc', 'label', 'meta', 'nav', 'button'];

function rgbToHsl(r: number, g: number, b: number) {
  const [rr, gg, bb] = [r / 255, g / 255, b / 255];
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  if (d) h = max === rr ? ((gg - bb) / d + 6) % 6 : max === gg ? (bb - rr) / d + 2 : (rr - gg) / d + 4;
  return { h: h * 60, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l, chroma: d };
}
function hsl(hex: string) {
  const ch = (i: number) => parseInt(hex.slice(i, i + 2), 16);
  const { h, chroma: s, l } = rgbToHsl(ch(1), ch(3), ch(5));
  return { h, s, l };
}
function hexRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const f = h.length <= 4 ? [...h.slice(0, 3)].map((c) => c + c).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)) as [number, number, number];
}
function lum(hex: string) {
  const [r, g, b] = hexRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
const val = (name: string) => declAll(name).at(-1) as string;

/** Files of the dark scope: portal, login, checkout, tokens. Test files are excluded. */
function scopeFiles(exts: string[]): string[] {
  const walk = (dir: string): string[] =>
    readdirSync(dir, { recursive: true, encoding: 'utf8' })
      .filter((f) => exts.some((e) => f.endsWith(e)) && !/\.test\./.test(f))
      .map((f) => join(dir, f));
  return [
    ...walk(join(src, 'portal')),
    ...walk(join(src, 'labs')),
    join(src, 'pages/login.css'), join(src, 'pages/checkout.css'), join(src, 'design/tokens.css'), join(src, 'design/theme-ink.css'),
    ...['Login', 'Checkout', 'CheckoutResult'].map((n) => join(src, `pages/${n}.tsx`)),
  ].filter((f) => exts.some((e) => f.endsWith(e)));
}
const scoped = scopeFiles(['.css', '.tsx', '.ts']).map((f) => ({ f: f.slice(src.length), text: readFileSync(f, 'utf8') }));
const scopedCss = scoped.filter((s) => s.f.endsWith('.css'));
// Shared files that also render in the dark scope (the landing and legal pages use them too).
const sharedFiles = [join(src, 'design/components.css'), join(src, 'components/site-shell.css'), fileURLToPath(new URL('../../../../packages/ui/src/tokens.css', import.meta.url))];
const shared = sharedFiles.map((f) => ({ f: f.slice(f.indexOf('apps') >= 0 ? f.indexOf('apps') : f.indexOf('packages')), text: readFileSync(f, 'utf8') }));
const guarded = [...scoped, ...shared];
const scopedTsx = scoped.filter((s) => s.f.endsWith('.tsx'));
const outsideTokens = scopedCss.filter((s) => !s.f.endsWith('tokens.css'));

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

  it('keeps light backgrounds for the public site', () => {
    for (const name of ['--bg', '--surface', '--surface-2']) {
      expect(hsl(decl(name) as string).l, name).toBeGreaterThan(0.9);
    }
  });
});

describe('official dark palette', () => {
  it.each(Object.entries(palette))('%s is %s', (name, value) => {
    expect(declAll(name).map((v) => v.toLowerCase())).toContain(value.toLowerCase());
  });

  it.each(stateTones)('defines state tone %s', (name) => {
    expect(declAll(name).length).toBeGreaterThan(0);
  });

  it.each(typeRoles)('defines the --type-%s role with size, weight, leading and tracking', (role) => {
    expect(decl(`--type-${role}`)).toMatch(/var\(--text-\d+\)|clamp\(/);
    expect(decl(`--type-${role}-tracking`)).toBeTruthy();
  });

  it('keeps only the brand families', () => {
    for (const { f, text } of scopedCss) {
      for (const m of text.matchAll(/font-family:\s*([^;}]+)/g)) expect(m[1], f).toMatch(/^var\(--font-(ui|display|code)\)/);
    }
  });
});

describe('WCAG AA contrast (Fatia 2)', () => {
  const bgs = ['#080808', '#0D0A0B', '#151012', '#21171B'];
  const ink = () => ({
    offwhite: val('--offwhite'), muted: val('--text-muted'), ok: val('--ok'), warn: val('--warn'), danger: val('--danger'), info: val('--info'),
  });

  it('text tones reach 4.5:1 on every ink background', () => {
    for (const [name, hex] of Object.entries(ink())) {
      const real = hex.startsWith('var(') ? val(hex.slice(4, -1)) : hex;
      for (const bg of bgs) expect(contrast(real, bg), `${name} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('offwhite on wine fills reaches 4.5:1', () => {
    for (const w of ['--wine-700', '--wine-600', '--wine-500']) expect(contrast(val('--offwhite'), val(w)), w).toBeGreaterThanOrEqual(4.5);
  });

  it('strong border reaches 3:1 for form controls', () => {
    for (const bg of bgs) expect(contrast(val('--border-strong'), bg), bg).toBeGreaterThanOrEqual(3);
  });

  it('danger stays visibly apart from the wine accent', () => {
    expect(contrast(val('--danger'), val('--wine-500'))).toBeGreaterThanOrEqual(2.2);
  });
});

describe('Knust Labs palette', () => {
  it.each(Object.entries(labsPalette))('%s is %s', (name, value) => {
    expect(declAll(name).map((v) => v.toLowerCase())).toContain(value.toLowerCase());
  });

  it('keeps text readable at 4.5:1 on every Labs background', () => {
    const bgs = ['--lb-bg', '--lb-surface', '--lb-raised'].map(val);
    for (const t of ['--lb-ink', '--lb-muted']) for (const bg of bgs) expect(contrast(val(t), bg), `${t} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps ink readable on the wine fills and coral readable on the page', () => {
    for (const w of ['--lb-wine-500', '--lb-wine-700']) expect(contrast(val('--lb-ink'), val(w)), w).toBeGreaterThanOrEqual(4.5);
    expect(contrast(val('--lb-coral'), val('--lb-bg'))).toBeGreaterThanOrEqual(4.5);
  });
});

describe('light Labs theme', () => {
  const light = /html:has\(\.labs-home > main\) \{([^}]*)\}/.exec(css)![1]!;
  const value = (name: string) => new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(light)![1]!;

  it('keeps text at 4.5:1 and control edges at 3:1 on every light surface', () => {
    for (const bg of ['--lb-bg', '--lb-surface', '--lb-raised', '--lb-glow'].map(value)) {
      for (const tone of ['--lb-ink', '--lb-muted', '--lb-coral']) expect(contrast(value(tone), bg), `${tone} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const bg of ['--lb-bg', '--lb-surface'].map(value)) expect(contrast(value('--border-strong'), bg), bg).toBeGreaterThanOrEqual(3);
  });
});

describe('dark scope guard (portal, login, checkout)', () => {
  // Official palette values are exempt by name: #21171B is near-black but reads 336deg at 18% saturation.
  const official = new Set([...Object.values(palette), ...Object.values(labsPalette)].map((v) => v.toLowerCase()));
  const banned = ['e8bcd6', 'f4d7e7', 'c78fb0', 'f1cfe2', 'c99ab9', '0a0709', '120c10', '1a1117', '1d131a', 'f4eef1'];

  it('has files to scan', () => {
    expect(scoped.length).toBeGreaterThan(20);
  });

  it('never reintroduces the retired lilac/plum colors', () => {
    for (const { f, text } of scoped) for (const hex of banned) expect(text.toLowerCase().includes(hex), `${f} ${hex}`).toBe(false);
  });

  it('has no pink, purple or lilac word or named color', () => {
    for (const { f, text } of guarded) expect(text, f).not.toMatch(/\b(violet|purple|fuchsia|pink|lilac|magenta|hotpink|deeppink|rebeccapurple|orchid|plum|lavender)\b/i);
  });

  it('uses no oklch()/lab() colors and no pink/purple hsl()', () => {
    for (const { f, text } of guarded) {
      const code = text.replace(/\/\*[\s\S]*?\*\//g, '');
      expect(code, f).not.toMatch(/\b(oklch|oklab|lab|lch|hwb)\(/i);
      for (const m of code.matchAll(/hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%/gi)) {
        if (Number(m[2]) > 15) expect(Number(m[1]) < 250 || Number(m[1]) > 340, `${f} ${m[0]}`).toBe(true);
      }
    }
  });

  it('has no pink/purple hex in shared files', () => {
    for (const { f, text } of shared) {
      for (const m of text.matchAll(/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi)) {
        const { h, s } = rgbToHsl(...hexRgb(m[0]));
        if (s > 0.15) expect(h < 250 || h > 340, `${f} ${m[0]}`).toBe(true);
      }
    }
  });

  it('never leaves a wine (--signal) focus outline without a theme-ink override', () => {
    const ink = readFileSync(join(src, 'design/theme-ink.css'), 'utf8');
    const files = [...scopedCss.filter((s) => !s.f.endsWith('theme-ink.css')), ...shared];
    let found = 0;
    for (const { f, text } of files) {
      const code = text.replace(/\/\*[\s\S]*?\*\//g, '');
      for (const m of code.matchAll(/([^{}]+)\{([^{}]*outline(?:-color)?:[^;}]*var\(--signal\)[^}]*)\}/g)) {
        for (const sel of m[1]!.split(',').map((s) => s.trim()).filter(Boolean)) {
          found++;
          expect(ink.includes(sel), `${f}: ${sel}`).toBe(true);
        }
      }
    }
    expect(found).toBeGreaterThan(0);
  });

  it('has no hex or rgb() color with a pink/purple hue', () => {
    for (const { f, text } of scoped) {
      for (const m of text.matchAll(/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi)) {
        if (official.has(m[0].toLowerCase())) continue;
        const [r, g, b] = hexRgb(m[0]);
        const { h, s } = rgbToHsl(r, g, b);
        if (s > 0.15) expect(h < 250 || h > 340, `${f} ${m[0]}`).toBe(true);
      }
      for (const m of text.matchAll(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/g)) {
        const { h, s } = rgbToHsl(Number(m[1]), Number(m[2]), Number(m[3]));
        if (s > 0.15) expect(h < 250 || h > 340, `${f} ${m[0]}`).toBe(true);
      }
    }
  });

  it('keeps raw colors in tokens.css only (stylesheets consume tokens)', () => {
    for (const { f, text } of outsideTokens) expect(text.replace(/\/\*[\s\S]*?\*\//g, ''), f).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(\s*\d/i);
  });

  it('has no loose font-size outside tokens.css', () => {
    for (const { f, text } of outsideTokens) {
      for (const m of text.matchAll(/font-size:\s*([^;}]+)/g)) expect(m[1], f).toMatch(/^var\(--(text|type)-/);
      for (const m of text.matchAll(/(?<![-\w])font:\s*([^;}]+)/g)) expect(m[1], f).toMatch(/^(var\(--type-|inherit)/);
    }
  });

  it('keeps Labs styles free of url(#id) references and raw font sizes', () => {
    const labs = scopedCss.filter((s) => s.f.includes('labs'));
    expect(labs.length).toBeGreaterThan(5);
    for (const { f, text } of labs) {
      expect(text, f).not.toMatch(/url\(\s*['"]?#/);
      for (const m of text.matchAll(/font-size:\s*([^;}]+)/g)) expect(m[1], f).not.toMatch(/clamp\(|#|rgba?\(/);
    }
  });

  it('has no Tailwind text-size utility in TSX', () => {
    for (const { f, text } of scopedTsx) expect(text, f).not.toMatch(/\btext-(xs|sm|base|lg|xl|2xl|3xl)\b/);
  });

  it('keeps legacy --k-* tokens as pure aliases', () => {
    expect(uiCss.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });
});

describe('Knust Labs light home (white and wine)', () => {
  const block = /html:has\(\.labs-home \.lb-home\)\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
  const light = (name: string) => new RegExp(String.raw`--${name}:\s*(#[0-9a-fA-F]{6});`).exec(block)?.[1] ?? '';

  it('defines the light scope with one declaration per line', () => {
    expect(block).not.toBe('');
    for (const line of block.split('\n')) expect((line.match(/;/g) ?? []).length, line).toBeLessThanOrEqual(1);
  });

  it('keeps ink, muted and coral readable on the light surfaces', () => {
    const bgs = ['--lb-bg', '--lb-surface', '--lb-raised'].map((n) => light(n.slice(2)));
    for (const t of ['--lb-ink', '--lb-muted', '--lb-coral']) {
      for (const bg of bgs) expect(contrast(light(t.slice(2)), bg), `${t} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps white text readable on the wine fills', () => {
    for (const w of ['--lb-wine-500', '--lb-wine-700']) expect(contrast(light('lb-on-wine'), light(w.slice(2))), w).toBeGreaterThanOrEqual(4.5);
  });
});

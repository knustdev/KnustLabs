import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Measured in Edge with SwiftShader: each of these made the home stutter.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('page background cost while scrolling', () => {
  const css = read('../styles.css');

  it('never attaches the body background to the viewport, which repaints the whole page on every scroll frame', () => {
    expect(css).not.toMatch(/background-attachment:\s*fixed/);
  });

  it('keeps the glows on a fixed layer behind the content, except in the dark scene', () => {
    expect(css).toMatch(/body::before\s*\{[^}]*position:\s*fixed;[^}]*z-index:\s*-1;[^}]*radial-gradient/);
    expect(read('../landing-dark.css')).toMatch(/html\[data-scene='dark'\] body::before\s*\{\s*display:\s*none;/);
  });
});

describe('labs home compositing cost', () => {
  it('has no backdrop blur on the sticky header', () => {
    expect(read('../labs/labs-shell.css')).not.toContain('backdrop-filter');
  });

  it('keeps the card art still until its card is hovered or focused', () => {
    const css = read('../labs/labs-catalog.css');
    expect(css).toMatch(/\.lb-screens \.lb-art-trail\s*\{\s*animation-play-state:\s*paused;/);
    expect(css).toMatch(/\.lb-card:hover \.lb-art-trail,\s*\.lb-screens > \.lb-card:focus-within \.lb-art-trail\s*\{\s*animation-play-state:\s*running;/);
  });
});

describe('labs section container', () => {
  it('starts in the same column as the header, hero and footer', () => {
    // Those pad inside --grid-max; sections are padded outside, so the inner box takes the margin off its width.
    expect(read('../labs/labs-hero.css')).toContain('.lb-section-inner { max-width: calc(var(--grid-max) - 2 * var(--grid-margin)); margin-inline: auto; }');
  });
});

describe('portal shell background', () => {
  const css = read('../portal/portal-flow.css');

  it('paints the glow on a fixed layer of its own instead of a fixed background', () => {
    expect(css).not.toMatch(/\.kp-shell\s*\{[^}]*\bfixed,/);
    expect(css).toMatch(/\.kp-shell\s*\{[^}]*isolation:\s*isolate;/);
    expect(css).toMatch(/\.kp-shell::before\s*\{[^}]*position:\s*fixed;[^}]*z-index:\s*-1;[^}]*radial-gradient/);
  });
});

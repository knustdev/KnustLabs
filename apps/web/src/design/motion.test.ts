import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./motion.css', import.meta.url), 'utf8');

describe('scroll-linked headings', () => {
  const rule = css.split('\n').find((line) => line.startsWith('main section[data-scroll] h2'))!;

  it('leaves the portal alone', () => {
    expect(rule).toContain('h2:not(.kp-shell *)');
    // Labs titles stay aligned with their eyebrow: no sideways drift there.
    expect(rule).toContain(':not(.labs-home *)');
  });

  it('never dims a title and never moves it over the text above or below', () => {
    expect(rule).not.toContain('opacity');
    expect(rule).toMatch(/translate3d\(calc\(.*\), 0, 0\)/);
  });
});

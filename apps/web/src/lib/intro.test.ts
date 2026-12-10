import { describe, expect, it } from 'vitest';
import { shouldShowIntro } from './intro';

describe('shouldShowIntro', () => {
  it('shows only with webgl, motion and first visit', () => {
    expect(shouldShowIntro({ webgl: true, reducedMotion: false, seen: false })).toBe(true);
    expect(shouldShowIntro({ webgl: false, reducedMotion: false, seen: false })).toBe(false);
    expect(shouldShowIntro({ webgl: true, reducedMotion: true, seen: false })).toBe(false);
    expect(shouldShowIntro({ webgl: true, reducedMotion: false, seen: true })).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { chapterProgress, layoutTop } from './storyProgress';

describe('chapterProgress', () => {
  it('stays at 0 until the first anchor crosses the reading line (vh / 2)', () => {
    expect(chapterProgress([500, 900, 1300, 1700], 800)).toBe(0);
    expect(chapterProgress([400, 800, 1200, 1600], 800)).toBe(0);
  });

  it('reaches k when anchor k crosses the reading line', () => {
    expect(chapterProgress([0, 400, 800, 1200], 800)).toBe(1);
    expect(chapterProgress([0, 200, 400, 600], 800)).toBe(2);
    expect(chapterProgress([-100, -50, 100, 400], 800)).toBe(3);
  });

  it('interpolates linearly between two anchors', () => {
    expect(chapterProgress([0, 400, 800, 1200], 400)).toBeCloseTo(0.5, 10);
    expect(chapterProgress([0, 400, 800, 1200], 200)).toBeCloseTo(0.25, 10);
    expect(chapterProgress([0, 400, 800, 1200], 1200)).toBeCloseTo(1.5, 10);
  });

  it('clamps to 3 once every anchor has crossed the line', () => {
    expect(chapterProgress([-900, -600, -300, -100], 800)).toBe(3);
  });

  it('never divides by zero when anchors share a position', () => {
    expect(Number.isFinite(chapterProgress([100, 100, 100, 100], 200))).toBe(true);
    expect(chapterProgress([100, 100, 100, 100], 200)).toBe(3);
    expect(chapterProgress([100, 100, 500, 900], 200)).toBe(1);
  });
});

describe('layoutTop', () => {
  it('keeps the layout top when the heading has no transform', () => {
    expect(layoutTop(300, 'none')).toBe(300);
  });

  it("removes a vertical translate so the reading does not follow the heading's own motion", () => {
    expect(layoutTop(324, 'matrix(1, 0, 0, 1, 0, 24)')).toBe(300);
  });

  it('handles the matrix3d form that translate3d computes to', () => {
    expect(layoutTop(324, 'matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 24, 0, 1)')).toBe(300);
  });

  it('ignores a horizontal translate, as before the motion change', () => {
    expect(layoutTop(300, 'matrix(1, 0, 0, 1, -24, 0)')).toBe(300);
  });
});

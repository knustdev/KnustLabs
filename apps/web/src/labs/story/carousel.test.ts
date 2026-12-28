import { describe, expect, it } from 'vitest';
import { keyTarget, shouldRotate, SLIDE_MS, swipeStep, wrapIndex } from './carousel';

describe('labs home carousel', () => {
  it('holds each slide for about six seconds', () => {
    expect(SLIDE_MS).toBe(6000);
  });

  it('wraps around at both ends', () => {
    expect([-1, 0, 3, 4].map((i) => wrapIndex(i, 4))).toEqual([3, 0, 3, 0]);
  });

  it('moves one slide on a clear horizontal drag only', () => {
    expect(swipeStep(-80, 360)).toBe(1);
    expect(swipeStep(80, 360)).toBe(-1);
    expect(swipeStep(30, 360)).toBe(0);
    expect(swipeStep(-30, 120)).toBe(1);
  });

  it('maps arrows, Home and End to a slide', () => {
    expect(keyTarget('ArrowRight', 3, 4)).toBe(0);
    expect(keyTarget('ArrowLeft', 0, 4)).toBe(3);
    expect(keyTarget('Home', 2, 4)).toBe(0);
    expect(keyTarget('End', 0, 4)).toBe(3);
    expect(keyTarget('Enter', 0, 4)).toBeNull();
  });

  it('rotates only when nothing holds it', () => {
    const free = { paused: false, hovered: false, focused: false, hidden: false, inView: true, dragging: false };
    expect(shouldRotate(free)).toBe(true);
    for (const key of ['paused', 'hovered', 'focused', 'hidden', 'dragging'] as const) {
      expect(shouldRotate({ ...free, [key]: true })).toBe(false);
    }
    expect(shouldRotate({ ...free, inView: false })).toBe(false);
  });
});

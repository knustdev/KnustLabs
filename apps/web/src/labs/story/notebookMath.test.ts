import { describe, expect, it } from 'vitest';
import { fitDistance, LID_MAX, notebookPose, pointerTilt, type Vec3 } from './notebookMath';

describe('notebookPose', () => {
  const lid = (p: number, entry = 1) => notebookPose(p, entry).lid;

  it('starts closed and the entrance opens a quarter', () => {
    expect(lid(0, 0)).toBe(0);
    expect(lid(0)).toBeCloseTo(LID_MAX * 0.25);
  });

  it('opens with scroll, fully at the first chapter, and closes back when scrolling up', () => {
    const down = [0, 0.25, 0.5, 0.75, 1].map((p) => lid(p));
    expect([...down].sort((a, b) => a - b)).toEqual(down);
    expect(new Set(down).size).toBe(down.length);
    expect(lid(1)).toBeCloseTo(LID_MAX);
    expect(lid(0.5)).toBe(down[2]);
    expect(lid(3)).toBeCloseTo(LID_MAX);
  });

  it('approaches the screen at the second chapter, then steps back and turns', () => {
    expect(notebookPose(1, 1).zoom).toBe(0);
    expect(notebookPose(2, 1).zoom).toBe(1);
    expect(notebookPose(3, 1).zoom).toBe(0);
    expect(notebookPose(3, 1).yaw).toBeGreaterThan(notebookPose(2, 1).yaw + 0.3);
  });

  it('clamps bad input', () => {
    expect(lid(-4)).toBe(lid(0));
    expect(lid(NaN)).toBe(lid(0));
  });
});

describe('pointerTilt', () => {
  it('never exceeds 8 degrees', () => {
    const max = (8 * Math.PI) / 180;
    expect(pointerTilt(50)).toBeCloseTo(max);
    expect(pointerTilt(-50)).toBeCloseTo(-max);
    expect(pointerTilt(0)).toBe(0);
  });
});

describe('fitDistance', () => {
  const cube: Vec3[] = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z): Vec3 => [x, y, z])));
  const basis = { right: [1, 0, 0] as Vec3, up: [0, 1, 0] as Vec3, back: [0, 0, 1] as Vec3 };

  it.each([0.46, 1, 2.16])('keeps every corner inside the region at aspect %f', (aspect) => {
    const d = fitDistance(cube, [0, 0, 0], basis, 0.3, aspect, 0.5, 0.8);
    let widest = 0;
    for (const [x, y, z] of cube) {
      const nx = Math.abs(x) / ((d - z) * 0.3 * aspect);
      const ny = Math.abs(y) / ((d - z) * 0.3);
      expect(nx).toBeLessThanOrEqual(0.5 + 1e-9);
      expect(ny).toBeLessThanOrEqual(0.8 + 1e-9);
      widest = Math.max(widest, nx / 0.5, ny / 0.8);
    }
    expect(widest).toBeCloseTo(1);
  });
});

import { describe, expect, it } from 'vitest';
import { fitDistance, INTRO_END, notebookPixelRatio, tooSlow, LID_OPEN, lidAngle, OPEN_SECONDS, screenAt, screenGlow, SOLVE_SECONDS } from './notebookMotion';

describe('notebook motion', () => {
  it('opens the lid by time, from closed to open, without going back', () => {
    expect(lidAngle(0)).toBe(0);
    expect(lidAngle(OPEN_SECONDS)).toBe(LID_OPEN);
    expect(lidAngle(60)).toBe(LID_OPEN);
    let last = 0;
    for (let t = 0; t <= OPEN_SECONDS; t += 0.05) {
      expect(lidAngle(t)).toBeGreaterThanOrEqual(last);
      last = lidAngle(t);
    }
  });

  it('lights the screen only once the lid is well up', () => {
    expect(screenGlow(0.5)).toBe(0);
    expect(screenGlow(OPEN_SECONDS)).toBe(1);
  });

  it('backs the camera off until every point is inside the view', () => {
    const tan = 0.25;
    // Points in camera axes around the target: x right, y up, z towards the camera.
    const points = [[1, 0, 0], [0, 0.5, 0.3], [-0.2, -0.1, -0.4]] as const;
    for (const aspect of [0.5, 2]) {
      const d = fitDistance(points, tan, aspect);
      const inside = points.map(([x, y, z]) => Math.max(Math.abs(x) / ((d - z) * tan * aspect), Math.abs(y) / ((d - z) * tan)));
      expect(Math.max(...inside)).toBeCloseTo(1, 6);
    }
  });

  it('shows the pending pile while opening, then the slide from chaos to solved in about 2.5s', () => {
    expect(SOLVE_SECONDS).toBe(2.5);
    expect(screenAt(1, 0, INTRO_END)).toEqual({ scene: 0, k: 0, seconds: 1 });
    expect(screenAt(INTRO_END, 0, INTRO_END)).toMatchObject({ scene: 1, k: 0 });
    expect(screenAt(10 + SOLVE_SECONDS / 2, 2, 10)).toMatchObject({ scene: 3, k: 0.5 });
    expect(screenAt(60, 3, 10)).toMatchObject({ scene: 4, k: 1 });
  });

  it('caps the pixels of the canvas, whatever the screen density', () => {
    expect(notebookPixelRatio(1, 400, 300)).toBe(1);
    expect(notebookPixelRatio(3, 400, 300)).toBe(1.5);
    const big = notebookPixelRatio(2, 1200, 900);
    expect(1200 * 900 * big * big).toBeCloseTo(800_000, 0);
  });

  it('calls a device slow only after several long frames', () => {
    expect(tooSlow([200, 180, 190, 210])).toBe(false);
    expect(tooSlow([200, 180, 190, 210, 175])).toBe(true);
    expect(tooSlow([16, 17, 300, 16, 17, 16])).toBe(false);
  });
});

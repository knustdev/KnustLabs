import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { driveFace, fitFace } from './SetupHoloStage';

const face = () => ({ start: vi.fn(), stop: vi.fn(), renderStill: vi.fn(), resetPointer: vi.fn(), setHover: vi.fn() });

describe('driveFace', () => {
  it('runs the loop while visible and not paused', () => {
    const f = face();
    driveFace(f, { paused: false, visible: true });
    expect(f.start).toHaveBeenCalledTimes(1);
    expect(f.renderStill).not.toHaveBeenCalled();
  });

  it('the site pause stops the face and keeps one finished frame', () => {
    const f = face();
    driveFace(f, { paused: true, visible: true });
    expect(f.stop).toHaveBeenCalled();
    expect(f.renderStill).toHaveBeenCalledTimes(1);
    expect(f.resetPointer).toHaveBeenCalled();
    expect(f.start).not.toHaveBeenCalled();
  });

  it('stops without drawing off screen', () => {
    const f = face();
    driveFace(f, { paused: false, visible: false });
    expect(f.stop).toHaveBeenCalled();
    expect(f.start).not.toHaveBeenCalled();
    expect(f.renderStill).not.toHaveBeenCalled();
  });
});

describe('fitFace', () => {
  it('centers the head and scales it to the stage, never to zero', () => {
    const wide = fitFace(480, 560);
    expect(wide).toMatchObject({ offsetX: 0, offsetY: 0, opacity: 1 });
    expect(wide.scale).toBeGreaterThan(fitFace(200, 560).scale);
    expect(fitFace(0, 0).scale).toBe(0.25);
  });
});

describe('/setup stage wiring', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

  it('Layout mounts the new stage, without the boot overlay or the old stage', () => {
    const layout = read('../components/Layout.tsx');
    expect(layout).toContain('<SetupHoloStage />');
    expect(layout).not.toMatch(/SystemIntro|<HoloStage/);
  });

  it('never enters the gentle mode, follows the site pause and releases what it creates', () => {
    const src = read('./SetupHoloStage.tsx');
    expect(src).not.toContain('setGentle');
    for (const release of ['subscribeMotion', 'face.dispose()', 'face?.dispose()', 'canvas.remove()', 'disconnect()', "removeEventListener('pointermove'"]) {
      expect(src).toContain(release);
    }
  });
});

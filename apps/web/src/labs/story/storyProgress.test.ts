import { describe, expect, it, vi } from 'vitest';
import { SCENES, createStoryStore, sceneOf, storyAt } from './storyProgress';

describe('storyAt', () => {
  it('is 0 before the first block reaches the reading line', () => {
    expect(storyAt([{ top: 300, height: 100 }], 400)).toBe(0);
    expect(storyAt([{ top: 301, height: 100 }], 400)).toBe(0);
  });

  it('is the block index plus its fraction of the way past the line', () => {
    // Reading line is 0.75 * 400 = 300.
    expect(storyAt([{ top: 300, height: 100 }], 400)).toBe(0);
    expect(storyAt([{ top: 200, height: 200 }], 400)).toBeCloseTo(0.5);
    expect(storyAt([{ top: 0, height: 100 }, { top: 100, height: 100 }], 400)).toBeCloseTo(1.999);
  });

  it('caps each block below its next index', () => {
    expect(storyAt([{ top: 0, height: 100 }, { top: 0, height: 100 }], 400)).toBeLessThan(2);
  });

  it('ignores blocks with zero height', () => {
    expect(storyAt([{ top: 0, height: 0 }], 400)).toBe(0);
    expect(storyAt([{ top: 0, height: 100 }, { top: 0, height: 0 }], 400)).toBeLessThan(1);
  });

  it('never goes back as the page scrolls down', () => {
    const blocks = [0, 1, 2, 3, 4].map((i) => ({ top: 400 - i * 120, height: 120 }));
    let last = -1;
    for (let scroll = 0; scroll <= 800; scroll += 10) {
      const pos = storyAt(blocks.map((b) => ({ ...b, top: b.top - scroll })), 400);
      expect(pos).toBeGreaterThanOrEqual(last);
      last = pos;
    }
  });
});

describe('sceneOf', () => {
  it('maps the position to a scene and clamps it to the range', () => {
    expect(SCENES).toBe(5);
    expect(sceneOf(0)).toBe(0);
    expect(sceneOf(2.5)).toBe(2);
    expect(sceneOf(4.999)).toBe(4);
    expect(sceneOf(-1)).toBe(0);
    expect(sceneOf(10)).toBe(SCENES - 1);
  });
});

describe('createStoryStore', () => {
  it('starts at 0 and stores the last position', () => {
    const store = createStoryStore();
    expect(store.get()).toBe(0);
    store.set(1.5);
    expect(store.get()).toBe(1.5);
  });

  it('notifies only when the value changes', () => {
    const store = createStoryStore();
    const cb = vi.fn();
    store.subscribe(cb);
    store.set(0);
    expect(cb).not.toHaveBeenCalled();
    store.set(2);
    store.set(2);
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('stops notifying after the cancel function runs', () => {
    const store = createStoryStore();
    const cb = vi.fn();
    const off = store.subscribe(cb);
    off();
    store.set(3);
    expect(cb).not.toHaveBeenCalled();
  });
});

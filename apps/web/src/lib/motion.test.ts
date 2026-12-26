import { describe, expect, it, vi } from 'vitest';
import { MOTION_KEY, initMotion, isMotionPaused, setMotionPaused, subscribeMotion } from './motion';

const memory = (initial: Record<string, string> = {}) => {
  const data = { ...initial };
  const storage = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) };
  return { data, source: () => storage };
};
const root = () => ({ dataset: {} as Record<string, string | undefined> });

describe('motion pause', () => {
  it('runs by default', () => {
    const el = root();
    initMotion(memory().source, el);
    expect(isMotionPaused()).toBe(false);
    expect(el.dataset.motion).toBeUndefined();
  });
  it('writes the root attribute and storage, and notifies subscribers', () => {
    const el = root();
    const store = memory();
    const seen = vi.fn();
    const off = subscribeMotion(seen);
    setMotionPaused(true, store.source, el);
    expect(el.dataset.motion).toBe('paused');
    expect(store.data[MOTION_KEY]).toBe('paused');
    setMotionPaused(false, store.source, el);
    expect(el.dataset.motion).toBeUndefined();
    expect(store.data[MOTION_KEY]).toBe('running');
    expect(seen).toHaveBeenCalledTimes(2);
    off();
  });
  it('restores a stored pause', () => {
    const el = root();
    initMotion(memory({ [MOTION_KEY]: 'paused' }).source, el);
    expect(isMotionPaused()).toBe(true);
    expect(el.dataset.motion).toBe('paused');
  });
  it('survives blocked storage', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    const el = root();
    initMotion(blocked, el);
    expect(isMotionPaused()).toBe(false);
    setMotionPaused(true, blocked, el);
    expect(el.dataset.motion).toBe('paused');
    setMotionPaused(false, blocked, el);
  });
});

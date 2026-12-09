import { describe, expect, it } from 'vitest';
import { detectWebGL, shouldRender3D } from './capabilities';

describe('detectWebGL', () => {
  it('true when webgl2 works', () => {
    expect(detectWebGL(() => ({ getContext: (id) => (id === 'webgl2' ? {} : null) }))).toBe(true);
  });
  it('falls back to webgl', () => {
    expect(detectWebGL(() => ({ getContext: (id) => (id === 'webgl' ? {} : null) }))).toBe(true);
  });
  it('releases the probe context', () => {
    let lost = 0;
    const gl = { getExtension: (n: string) => (n === 'WEBGL_lose_context' ? { loseContext: () => { lost++; } } : null) };
    expect(detectWebGL(() => ({ getContext: () => gl }))).toBe(true);
    expect(lost).toBe(1);
  });
  it('false when no context', () => {
    expect(detectWebGL(() => ({ getContext: () => null }))).toBe(false);
  });
  it('false when canvas creation or context throws', () => {
    expect(detectWebGL(() => { throw new Error('x'); })).toBe(false);
    expect(detectWebGL(() => ({ getContext: () => { throw new Error('x'); } }))).toBe(false);
  });
});

describe('shouldRender3D', () => {
  it('renders with webgl and no restrictions', () => {
    expect(shouldRender3D({ webgl: true, reducedMotion: false, saveData: false })).toBe(true);
  });
  it('false without webgl', () => {
    expect(shouldRender3D({ webgl: false, reducedMotion: false, saveData: false })).toBe(false);
  });
  it('true with reduced motion (gentle loop)', () => {
    expect(shouldRender3D({ webgl: true, reducedMotion: true, saveData: false })).toBe(true);
  });
  it('saveData alone still renders (quality handles it)', () => {
    expect(shouldRender3D({ webgl: true, reducedMotion: false, saveData: true })).toBe(true);
  });
});

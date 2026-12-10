import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  endIntro,
  getFaceState,
  getStageStatus,
  isIntroActive,
  resetFaceStateStore,
  setFaceState,
  setStageStatus,
  startIntro,
  subscribeFaceState,
  subscribeStageStatus,
} from './faceStateStore';

beforeEach(resetFaceStateStore);

describe('faceStateStore', () => {
  it('notifies only on change and supports unsubscribe', () => {
    const l = vi.fn();
    const off = subscribeFaceState(l);
    setFaceState('READY TO BUILD');
    setFaceState('READY TO BUILD');
    expect(l).toHaveBeenCalledTimes(1);
    off();
    setFaceState('SYSTEM ONLINE');
    expect(l).toHaveBeenCalledTimes(1);
  });

  it('intro owns the state until it ends', () => {
    startIntro();
    expect(isIntroActive()).toBe(true);
    expect(getFaceState()).toBe('INITIALIZING EXPERIENCE');
    setFaceState('READY TO BUILD');
    expect(getFaceState()).toBe('INITIALIZING EXPERIENCE');
    endIntro('EXPLORING SOLUTIONS');
    expect(isIntroActive()).toBe(false);
    expect(getFaceState()).toBe('EXPLORING SOLUTIONS');
  });

  it('endIntro without a running intro is a no-op', () => {
    const l = vi.fn();
    subscribeFaceState(l);
    endIntro('READY TO BUILD');
    expect(l).not.toHaveBeenCalled();
    expect(getFaceState()).toBe('SYSTEM ONLINE');
  });

  it('tracks stage status', () => {
    const l = vi.fn();
    subscribeStageStatus(l);
    expect(getStageStatus()).toBe('pending');
    setStageStatus('running');
    setStageStatus('running');
    setStageStatus('fallback');
    expect(l).toHaveBeenCalledTimes(2);
    expect(getStageStatus()).toBe('fallback');
  });
});

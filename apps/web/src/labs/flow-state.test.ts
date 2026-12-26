import { describe, expect, it } from 'vitest';
import { FLOW_INITIAL, flowReducer, isAdvancing } from './flow-state';

describe('flowReducer', () => {
  it('advances and wraps from the last step to the first', () => {
    let s = FLOW_INITIAL;
    for (let i = 0; i < 5; i++) s = flowReducer(s, { type: 'tick', total: 6 });
    expect(s.index).toBe(5);
    expect(flowReducer(s, { type: 'tick', total: 6 }).index).toBe(0);
  });

  it('pauses and resumes', () => {
    const paused = flowReducer(FLOW_INITIAL, { type: 'toggle' });
    expect(isAdvancing(paused, false)).toBe(false);
    expect(isAdvancing(flowReducer(paused, { type: 'toggle' }), false)).toBe(true);
  });

  it('holds on hover/focus without touching the manual pause', () => {
    const held = flowReducer(FLOW_INITIAL, { type: 'hold', value: true });
    expect(isAdvancing(held, false)).toBe(false);
    const released = flowReducer(held, { type: 'hold', value: false });
    expect(released.paused).toBe(false);
    expect(isAdvancing(released, false)).toBe(true);
  });

  it('selects a step manually and keeps the pause state', () => {
    const s = flowReducer(flowReducer(FLOW_INITIAL, { type: 'toggle' }), { type: 'select', index: 3 });
    expect(s).toMatchObject({ index: 3, paused: true });
  });

  it('never advances while site motion is paused', () => {
    expect(isAdvancing(FLOW_INITIAL, true)).toBe(false);
  });
});

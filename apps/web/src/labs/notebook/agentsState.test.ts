import { describe, expect, it } from 'vitest';
import { AGENT_SCREEN } from '../../content/labs';
import { agentsState, TASK_SECONDS } from './agentsState';

describe('agentsState', () => {
  it('is pure and has the four agents all holding a task', () => {
    const a = agentsState(7);
    expect(agentsState(7)).toEqual(a);
    expect(a.agents.map((g) => g.name)).toEqual(['Leitura', 'Validação', 'Roteamento', 'Registro']);
    for (const g of a.agents) {
      expect(AGENT_SCREEN.tasks).toContain(g.task);
      expect(g.progress).toBeGreaterThanOrEqual(0);
      expect(g.progress).toBeLessThanOrEqual(1);
    }
  });

  it('keeps the screen changing over time', () => {
    const shot = (t: number) => JSON.stringify(agentsState(t).agents);
    expect(shot(1)).not.toBe(shot(2));
    expect(shot(2)).not.toBe(shot(2 + TASK_SECONDS));
  });

  it.each([2, 4])('passes each finished task on to the next agent (%i agents)', (count) => {
    let handoffs = 0;
    for (let t = 0; t < TASK_SECONDS * 4; t += 0.1) {
      for (const h of agentsState(t, count).handoffs) {
        handoffs++;
        expect(h.to).toBe(h.from + 1);
        // The receiver starts that same task later.
        const later = [...Array(40)].map((_, i) => agentsState(t + i * 0.1, count).agents[h.to]!.task);
        expect(later).toContain(h.task);
      }
    }
    expect(handoffs).toBeGreaterThan(0);
  });

  it('pulses on a finished task and decays', () => {
    const done = TASK_SECONDS * 0.8;
    expect(agentsState(done + 0.01).pulse).toBeGreaterThan(0.9);
    expect(agentsState(done + 0.6).pulse).toBeLessThan(agentsState(done + 0.01).pulse);
  });
});

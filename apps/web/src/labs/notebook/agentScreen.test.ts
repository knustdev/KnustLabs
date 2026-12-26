import { describe, expect, it } from 'vitest';
import { AGENT_SCREEN } from '../../content/labs';
import { agentsState } from './agentsState';
import { drawAgentScreen, type ScreenPalette } from './agentScreen';

const palette: ScreenPalette = { bg: 'a', surface: 'b', raised: 'c', wine: 'd', coral: 'e', ink: 'f', muted: 'g' };

/** A 2d context that records the text it is asked to draw. */
function recorder() {
  const texts: string[] = [];
  const state: Record<string, unknown> = {};
  const ctx = new Proxy(state, {
    get: (target, key: string) => {
      if (key === 'fillText') return (text: string) => texts.push(text);
      if (key === 'measureText') return (text: string) => ({ width: text.length * 10 });
      return key in target ? target[key] : () => undefined;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, texts };
}

const draw = (compact: boolean) => {
  const { ctx, texts } = recorder();
  drawAgentScreen(ctx, agentsState(5, compact ? 2 : 4), { compact, palette });
  return texts;
};

describe('drawAgentScreen', () => {
  it('shows the four agents, their tasks and the illustrative label, with no figures', () => {
    const texts = draw(false);
    for (const a of AGENT_SCREEN.agents) expect(texts).toContain(a.name);
    expect(texts).toContain(AGENT_SCREEN.label);
    for (const text of texts) expect(text).not.toMatch(/\d|%/);
  });

  it('never draws the travelling task over an agent status, in the compact screen', () => {
    type Rect = { x: number; y: number; w: number; h: number };
    const hits = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const statuses: readonly string[] = [AGENT_SCREEN.done, AGENT_SCREEN.working];
    let chips = 0;
    for (let t = 0; t < 30; t += 0.05) {
      const state = agentsState(t, 2);
      const tasks = state.handoffs.map((h) => h.task);
      const texts: Rect[] = [];
      const boxes: Rect[] = [];
      let size = 0;
      let align = 'left';
      let fill = '';
      const ctx = new Proxy({} as Record<string, unknown>, {
        get: (_, key: string) => {
          // About the advance of the screen font: 0.55em a character.
          const width = (s: string) => s.length * size * 0.55;
          if (key === 'measureText') return (s: string) => ({ width: width(s) });
          if (key === 'fillText')
            return (s: string, x: number, y: number) => {
              if (!statuses.includes(s)) return;
              const w = width(s);
              texts.push({ x: align === 'right' ? x - w : align === 'center' ? x - w / 2 : x, y: y - size / 2, w, h: size });
            };
          if (key === 'roundRect')
            return (x: number, y: number, w: number, h: number) => {
              if (fill === palette.wine && w > 40) boxes.push({ x, y, w, h });
            };
          return () => undefined;
        },
        set: (_, key: string, value: string) => {
          if (key === 'font') size = Number(/(\d+(\.\d+)?)px/.exec(value)![1]);
          if (key === 'textAlign') align = value;
          if (key === 'fillStyle') fill = value;
          return true;
        },
      }) as unknown as CanvasRenderingContext2D;
      drawAgentScreen(ctx, state, { compact: true, palette });
      expect(boxes).toHaveLength(tasks.length);
      chips += boxes.length;
      for (const chip of boxes) for (const label of texts) expect(hits(chip, label), `t=${t.toFixed(2)}`).toBe(false);
    }
    expect(chips).toBeGreaterThan(0);
  });

  it('shows only two agents when compact', () => {
    const texts = draw(true);
    expect(AGENT_SCREEN.agents.filter((a) => texts.includes(a.name)).map((a) => a.name)).toEqual(['Leitura', 'Validação']);
    expect(texts).toContain(AGENT_SCREEN.label);
  });
});

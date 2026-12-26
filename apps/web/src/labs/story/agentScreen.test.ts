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

  it('shows only two agents when compact', () => {
    const texts = draw(true);
    expect(AGENT_SCREEN.agents.filter((a) => texts.includes(a.name)).map((a) => a.name)).toEqual(['Leitura', 'Validação']);
    expect(texts).toContain(AGENT_SCREEN.label);
  });
});

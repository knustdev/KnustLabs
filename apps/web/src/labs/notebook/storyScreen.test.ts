import { describe, expect, it } from 'vitest';
import { STORY_NOTE, STORY_SCREEN } from '../../content/labsHome';
import { drawStoryScreen, storyScreenState, type ScreenPalette } from './storyScreen';

const palette: ScreenPalette = { bg: 'a', surface: 'b', raised: 'c', wine: 'd', coral: 'e', ink: 'f', muted: 'g', onWine: 'h' };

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

const draw = (pos: number, seconds = 5) => {
  const { ctx, texts } = recorder();
  drawStoryScreen(ctx, storyScreenState(pos, seconds), palette);
  return texts;
};

const { pending, invoices, bank, chat, done } = STORY_SCREEN;

describe('storyScreenState', () => {
  it('keeps a chapter in chaos until 0.35, resolves row by row and is done at 0.8', () => {
    expect(Math.max(...storyScreenState(1.35, 0).rows)).toBeLessThan(0.001);
    const mid = storyScreenState(1.55, 0).rows;
    expect(mid[0]).toBeGreaterThan(mid[3]!);
    expect(storyScreenState(1.8, 0).rows.map((r) => r.toFixed(3))).toEqual(['1.000', '1.000', '1.000', '1.000']);
  });

  it('changes the hero with time and never a chapter', () => {
    expect(storyScreenState(0, 1).newest).not.toBe(storyScreenState(0, 3).newest);
    for (const pos of [1.5, 2.5, 3.5, 4.5]) expect(storyScreenState(pos, 1)).toEqual(storyScreenState(pos, 30));
  });
});

describe('drawStoryScreen', () => {
  it('labels the five scenes as illustrative, titled and with no figures', () => {
    const titles = [pending, invoices, bank, chat, done].map((s) => s.title);
    for (let scene = 0; scene < 5; scene++) {
      for (const k of [0.2, 0.6, 0.9]) {
        const texts = draw(scene + k);
        expect(texts).toContain(STORY_NOTE);
        expect(texts).toContain(titles[scene]);
        for (const text of texts) expect(text).not.toMatch(/\d|%/);
      }
    }
  });

  it('piles up new pending tasks in the hero', () => {
    expect(draw(0, 0)).toContain(pending.cards[0]);
    expect(draw(0, 0).join('|')).not.toBe(draw(0, 1.5).join('|'));
  });

  it.each([
    [1, invoices.todo, invoices.done],
    [2, bank.missing, bank.matched],
    [3, chat.questions[0], chat.answers[0]],
  ])('shows chapter %i as chaos at 0.2 and solved at 0.9', (scene, before, after) => {
    expect(draw(scene + 0.2)).toContain(before);
    expect(draw(scene + 0.2)).not.toContain(after);
    expect(draw(scene + 0.9)).toContain(after);
    // The customer questions stay on screen, answered.
    if (scene !== 3) expect(draw(scene + 0.9)).not.toContain(before);
  });

  it('ends on a clean screen that says it runs alone', () => {
    expect(draw(4.2)).not.toContain(done.message);
    expect(draw(4.9)).toContain(done.message);
  });
});

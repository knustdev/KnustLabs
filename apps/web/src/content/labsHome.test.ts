import { describe, expect, it } from 'vitest';
import { STORY_CHAPTERS, STORY_HERO, STORY_LABELS, STORY_NOTE, STORY_TURN } from './labsHome';

const texts = JSON.stringify([STORY_HERO, STORY_NOTE, STORY_CHAPTERS, STORY_LABELS, STORY_TURN]);

describe('labsHome content', () => {
  it('has no digits, percentages or curly quotes in the copy', () => {
    expect(texts).not.toMatch(/\d/);
    expect(texts).not.toContain('%');
    expect(texts).not.toMatch(/[\u201C\u201D\u2018\u2019]/);
  });

  it('keeps three chapters with unique ids', () => {
    expect(STORY_CHAPTERS).toHaveLength(3);
    expect(new Set(STORY_CHAPTERS.map((c) => c.id)).size).toBe(3);
  });
});

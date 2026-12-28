/** Scenes of the Labs story: the hero, three chapters and the closing turn. */
export const SCENES = 5;

/**
 * Position in the story: the index of the last block whose top has passed the reading line (75% of the viewport),
 * plus how far that block has travelled past the line. Fraction is capped below 1 so it never reaches the next index.
 */
export function storyAt(blocks: readonly { top: number; height: number }[], viewport: number): number {
  const line = viewport * 0.75;
  let pos = 0;
  blocks.forEach((b, i) => {
    if (b.height > 0 && b.top <= line) pos = i + Math.min(0.999, (line - b.top) / b.height);
  });
  return pos;
}

export const sceneOf = (pos: number): number => Math.min(SCENES - 1, Math.max(0, Math.floor(pos)));

export interface StoryStore {
  get(): number;
  set(pos: number): void;
  subscribe(cb: () => void): () => void;
}

export function createStoryStore(): StoryStore {
  let value = 0;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(pos) {
      if (pos === value) return;
      value = pos;
      listeners.forEach((cb) => cb());
    },
    subscribe(cb) {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
  };
}

import { describe, expect, it } from 'vitest';
import { heroLayoutFor } from './layout';

describe('heroLayoutFor', () => {
  it.each([['high', 60], ['medium', 45], ['low', 30]] as const)('caps the %s tier at %d fps in view', (tier, fps) => {
    expect(heroLayoutFor({ tier, inHero: true })).toEqual({ mode: 'hero', fps });
  });

  it.each(['high', 'medium', 'low'] as const)('pauses the %s tier outside the hero', (tier) => {
    expect(heroLayoutFor({ tier, inHero: false })).toEqual({ mode: 'paused', fps: 0 });
  });
});

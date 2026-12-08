import { describe, expect, it } from 'vitest';
import { heroLayoutFor } from './layout';

describe('heroLayoutFor', () => {
  it('uses full scale in the hero, capped by tier fps', () => {
    expect(heroLayoutFor({ viewportWidth: 1440, tier: 'high', inHero: true })).toEqual({ mode: 'hero', scale: 1, opacity: 1, fps: 60 });
    expect(heroLayoutFor({ viewportWidth: 800, tier: 'medium', inHero: true }).fps).toBe(45);
    expect(heroLayoutFor({ viewportWidth: 400, tier: 'low', inHero: true }).fps).toBe(30);
  });

  it('goes ambient on desktop outside the hero', () => {
    const l = heroLayoutFor({ viewportWidth: 1280, tier: 'medium', inHero: false });
    expect(l).toEqual({ mode: 'ambient', scale: 0.55, opacity: 0.35, fps: 30 });
  });

  it('pauses on small viewports or low tier outside the hero', () => {
    expect(heroLayoutFor({ viewportWidth: 1023, tier: 'high', inHero: false }).mode).toBe('paused');
    expect(heroLayoutFor({ viewportWidth: 1600, tier: 'low', inHero: false })).toMatchObject({ mode: 'paused', fps: 0 });
  });
});

import type { Tier } from './quality';

export type HeroMode = 'hero' | 'ambient' | 'paused';

export interface HeroLayout {
  mode: HeroMode;
  /** Multiplier over the size the stage fits for the current mode. */
  scale: number;
  opacity: number;
  /** Frame cap; 0 when paused. */
  fps: number;
}

export interface HeroLayoutInput {
  viewportWidth: number;
  tier: Tier;
  inHero: boolean;
}

const TIER_FPS: Record<Tier, number> = { high: 60, medium: 45, low: 30 };
export const AMBIENT_MIN_WIDTH = 1024;

export function heroLayoutFor({ viewportWidth, tier, inHero }: HeroLayoutInput): HeroLayout {
  if (inHero) return { mode: 'hero', scale: 1, opacity: 1, fps: TIER_FPS[tier] };
  if (viewportWidth >= AMBIENT_MIN_WIDTH && tier !== 'low') {
    return { mode: 'ambient', scale: 0.55, opacity: 0.35, fps: 30 };
  }
  return { mode: 'paused', scale: 1, opacity: 0, fps: 0 };
}

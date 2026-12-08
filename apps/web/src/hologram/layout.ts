import type { Tier } from './quality';

export type HeroMode = 'hero' | 'paused';

export interface HeroLayout {
  mode: HeroMode;
  /** Frame cap; 0 when paused. */
  fps: number;
}

export interface HeroLayoutInput {
  tier: Tier;
  inHero: boolean;
}

const TIER_FPS: Record<Tier, number> = { high: 60, medium: 45, low: 30 };
export function heroLayoutFor({ tier, inHero }: HeroLayoutInput): HeroLayout {
  return inHero ? { mode: 'hero', fps: TIER_FPS[tier] } : { mode: 'paused', fps: 0 };
}

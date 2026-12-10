export type Tier = 'high' | 'medium' | 'low';

export interface QualityInput {
  width: number;
  dpr: number;
  cores?: number;
  memoryGB?: number;
  saveData?: boolean;
}

export interface Quality {
  tier: Tier;
  particles: number;
  orbit: number;
  dprCap: number;
  fps: number;
  /** Brightness/point-size gain: fewer points on low tiers need more light per point. Free: a uniform, no extra draw. */
  exposure: number;
}

export const MAX_PARTICLES = 6000;

const TIERS: Record<Tier, Quality> = {
  high: { tier: 'high', particles: 6000, orbit: 900, dprCap: 2, fps: 60, exposure: 1 },
  medium: { tier: 'medium', particles: 3000, orbit: 450, dprCap: 1.5, fps: 45, exposure: 1.15 },
  low: { tier: 'low', particles: 1200, orbit: 150, dprCap: 1.25, fps: 30, exposure: 1.55 },
};

export function qualityForTier(tier: Tier): Quality {
  const q = TIERS[tier];
  return { ...q, particles: Math.min(q.particles, MAX_PARTICLES) };
}

export function lowerTier(tier: Tier): Tier {
  return tier === 'high' ? 'medium' : 'low';
}

export function chooseQuality(input: QualityInput): Quality {
  const { width, cores, memoryGB, saveData } = input;
  if (saveData || width < 640 || (memoryGB !== undefined && memoryGB <= 2) || (cores !== undefined && cores < 4)) {
    const q = qualityForTier('low');
    return saveData ? { ...q, dprCap: 1 } : q;
  }
  if (width < 1024 || (cores !== undefined && cores < 8)) return qualityForTier('medium');
  return qualityForTier('high');
}

export interface FpsGovernorOptions {
  targetFps: number;
  windowFrames: number;
  cooldownMs: number;
}

export interface FpsGovernor {
  push(dtMs: number, nowMs: number): 'down' | 'none';
}

/**
 * Only ever steps down. Uses the window median so one spike does not trigger it.
 * `push` takes the raw rAF delta (display cadence), not the throttled render interval:
 * a 45 fps target under 60 Hz vsync renders every 33 ms by design, which is not load.
 * Limit = 1.5x the 60 Hz frame budget (25 ms); never stricter for targets under 60.
 * ponytail: displays capped at 30 Hz (battery saver) read as slow and step down; acceptable.
 */
export function createFpsGovernor({ targetFps, windowFrames, cooldownMs }: FpsGovernorOptions): FpsGovernor {
  const limit = (1000 / Math.max(targetFps, 60)) * 1.5;
  let frames: number[] = [];
  let lastDown = -Infinity;
  return {
    push(dtMs, nowMs) {
      if (nowMs - lastDown < cooldownMs) return 'none';
      frames.push(dtMs);
      if (frames.length < windowFrames) return 'none';
      const sorted = [...frames].sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
      frames = [];
      if (median > limit) {
        lastDown = nowMs;
        return 'down';
      }
      return 'none';
    },
  };
}

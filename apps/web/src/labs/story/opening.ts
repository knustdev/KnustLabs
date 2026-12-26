import { shouldShowIntro } from '../../lib/intro';

export const OPENING_MS = 2500;
export const OPENING_SEEN_KEY = 'knust-labs-opening-seen';

export interface OpeningEnv {
  /** The visitor paused motion on this site. */
  paused: boolean;
  webgl: boolean;
  seen: boolean;
  hash: string;
}

/** Opening only on a first visit with WebGL and motion not paused, and never on a direct section link. */
export function shouldShowOpening(env: OpeningEnv): boolean {
  // The frozen intro helper calls the pause flag by its older name.
  return !env.hash && shouldShowIntro({ webgl: env.webgl, seen: env.seen, reducedMotion: env.paused });
}

type StorageSource = () => Pick<Storage, 'getItem' | 'setItem'>;

/** Storage access can throw (blocked storage), so the getter runs inside try. */
export function hasSeenOpening(source: StorageSource = () => window.sessionStorage): boolean {
  try {
    return source().getItem(OPENING_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markOpeningSeen(source: StorageSource = () => window.sessionStorage): void {
  try {
    source().setItem(OPENING_SEEN_KEY, '1');
  } catch {
    // Storage unavailable: the opening may replay, which is harmless.
  }
}

import { useSyncExternalStore } from 'react';
import { getStageStatus, subscribeStageStatus } from '../lib/faceStateStore';

/** Static poster: cyan line face. Shown until the 3D stage runs, and whenever it cannot. */
export function HoloFallback() {
  const status = useSyncExternalStore(subscribeStageStatus, getStageStatus);
  return (
    <div className={`holo-poster${status === 'running' ? ' is-hidden' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 200 260" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="100" cy="128" rx="92" ry="22" opacity="0.25" transform="rotate(-18 100 128)" />
        <path d="M100 18c-34 0-54 26-54 62 0 18 2 30 6 44 4 14 8 24 14 34 8 14 20 26 34 26s26-12 34-26c6-10 10-20 14-34 4-14 6-26 6-44 0-36-20-62-54-62Z" />
        <path d="M54 92c8-14 20-20 30-20M146 92c-8-14-20-20-30-20" opacity="0.7" />
        <path d="M66 104c6-5 14-5 20 0M114 104c6-5 14-5 20 0" />
        <circle cx="76" cy="106" r="2.5" />
        <circle cx="124" cy="106" r="2.5" />
        <path d="M100 108v34M92 146c4 3 12 3 16 0" opacity="0.8" />
        <path d="M82 172c10 6 26 6 36 0" opacity="0.8" />
        <path d="M70 214c-14 6-34 12-46 28M130 214c14 6 34 12 46 28M88 232v18M112 232v18" opacity="0.5" />
        <path d="M46 78h108M44 128h112M60 178h80" opacity="0.18" />
      </svg>
    </div>
  );
}

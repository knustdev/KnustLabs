import { useId, useSyncExternalStore } from 'react';
import { getStageStatus, subscribeStageStatus } from '../lib/faceStateStore';
import './Hologram.css';

/** Static portrait shown while the renderer loads or when motion is disabled. */
export function HoloFallback() {
  const status = useSyncExternalStore(subscribeStageStatus, getStageStatus);
  const contour = useId();
  return (
    <div className={`holo-portrait${status === 'running' ? ' is-hidden' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 260 280" fill="none" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
        <defs>
          <linearGradient id={contour} x1="0%" y1="0%" x2="100%" y2="85%">
            <stop stopColor="currentColor" />
            <stop offset="43%" stopColor="currentColor" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#913246" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id={`${contour}-fill`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop stopColor="#721C2D" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#4B101D" stopOpacity="0.16" />
          </linearGradient>
        </defs>
        <g stroke="#913246">
          <ellipse cx="132" cy="139" rx="118" ry="31" opacity=".62" transform="rotate(-16 132 139)" />
          <ellipse cx="132" cy="139" rx="112" ry="25" opacity=".31" transform="rotate(26 132 139)" />
          <path d="M17 139h226M132 21v232" strokeDasharray="1 6" opacity=".62" />
          <circle cx="20" cy="162" r="2" fill="#913246" />
          <circle cx="230" cy="107" r="1.7" fill="#913246" />
        </g>
        <g stroke={`url(#${contour})`}>
          <path fill={`url(#${contour}-fill)`} d="M132 25c-39 0-63 25-66 58l2 38c2 27 10 52 23 69 12 14 25 25 41 27 17-2 30-13 42-27 13-17 21-42 23-69l2-38c-3-33-27-58-67-58Z" />
          <path d="M86 53c10 1 25 8 46 8 22 0 38-7 47-8M73 80c19-4 43 1 59 11 19-10 39-15 58-10M77 153c14 11 30 17 44 17m21 0c16-1 33-8 45-17M88 182c13 6 29 9 44 9 16 0 32-3 45-9" opacity=".45" />
          <path d="M79 103c11-7 25-8 35-1m38 0c11-7 24-6 34 1M84 118c7-6 17-6 26 0m44 0c8-6 18-6 25 0M120 109c-1 11-4 21-8 29 1 5 8 7 13 7m17-34c1 11 4 21 8 29-1 3-6 6-11 6M113 160c10-5 17-5 22-3 4-2 10-2 19 2m-40 4c13 5 26 5 39-1" />
          <circle cx="98" cy="118" r="2.2" fill="currentColor" />
          <circle cx="166" cy="118" r="2.2" fill="currentColor" />
          <path d="M103 206c-1 19-8 27-24 34l-28 14m109-48c1 19 8 27 24 34l27 14M108 246c9 6 16 9 24 9s16-3 25-9" opacity=".58" />
        </g>
      </svg>
    </div>
  );
}

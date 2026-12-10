import { useSyncExternalStore } from 'react';
import { getFaceState, subscribeFaceState } from '../lib/faceStateStore';

/** Decorative status chip. Text is a visual echo of the page section, so it stays out of the a11y tree. */
export function StatusHud() {
  const state = useSyncExternalStore(subscribeFaceState, getFaceState);
  return (
    <span className="k-chip" aria-hidden="true">
      <span className="k-chip-dot" />
      <span key={state} className="k-chip-text">
        {state}
      </span>
    </span>
  );
}

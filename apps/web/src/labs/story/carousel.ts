/** Pure rules of the Labs home carousel. */

export const SLIDE_MS = 6000;

export const wrapIndex = (index: number, total: number): number => ((index % total) + total) % total;

/** Slides to move after a drag of `dx` pixels over a `width` wide carousel: left drags go forward. */
export function swipeStep(dx: number, width: number): -1 | 0 | 1 {
  if (Math.abs(dx) < Math.min(48, width * 0.2)) return 0;
  return dx < 0 ? 1 : -1;
}

export function keyTarget(key: string, index: number, total: number): number | null {
  if (key === 'ArrowRight') return wrapIndex(index + 1, total);
  if (key === 'ArrowLeft') return wrapIndex(index - 1, total);
  if (key === 'Home') return 0;
  return key === 'End' ? total - 1 : null;
}

export interface RotationState {
  paused: boolean;
  hovered: boolean;
  focused: boolean;
  dragging: boolean;
  hidden: boolean;
  inView: boolean;
}

/** The slides advance by themselves only while nobody is reading or holding them and they can be seen. */
export const shouldRotate = (s: RotationState): boolean =>
  s.inView && !s.paused && !s.hovered && !s.focused && !s.dragging && !s.hidden;

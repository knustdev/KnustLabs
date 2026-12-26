import { type RefObject, useEffect } from 'react';
import { isMotionPaused } from '../lib/motion';

/**
 * Pointer glow on the [data-glow] elements inside the container: one passive listener, rAF-batched, writes only
 * --gx/--gy (CSS does the rest). Off on pointers without hover and while motion is paused.
 * The frozen useCursorGlow stays untouched: it also follows the system motion setting.
 */
export function usePointerGlow(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia('(hover: none)').matches) return;
    let raf = 0;
    let last: PointerEvent | null = null;
    const apply = () => {
      raf = 0;
      const e = last;
      if (!e || !(e.target instanceof Element)) return;
      const host = e.target.closest<HTMLElement>('[data-glow]');
      if (!host) return;
      const r = host.getBoundingClientRect();
      host.style.setProperty('--gx', `${e.clientX - r.left}px`);
      host.style.setProperty('--gy', `${e.clientY - r.top}px`);
    };
    const onMove = (e: PointerEvent) => {
      if (isMotionPaused()) return;
      last = e;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    root.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      root.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [ref]);
}

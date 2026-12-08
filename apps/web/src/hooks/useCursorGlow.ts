import { type RefObject, useEffect } from 'react';

/**
 * Brilho que segue o ponteiro nos elementos [data-glow] dentro do container.
 * Um único listener passivo, atualizado por rAF; só escreve as variáveis --gx/--gy (CSS faz o resto).
 * Desligado com reduced-motion e em ponteiro sem hover.
 */
export function useCursorGlow(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce), (hover: none)').matches) return;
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

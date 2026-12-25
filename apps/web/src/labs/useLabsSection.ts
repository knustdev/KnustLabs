import { useEffect, useState } from 'react';
import { type SectionEntry, pickActiveSection } from '../lib/scroll';

/** Observa as seções da home Labs e devolve a mais visível. Mantém a ativa anterior quando nenhuma aparece. */
export function useLabsSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;

    const seen = new Map<string, SectionEntry>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          seen.set(e.target.id, {
            id: e.target.id,
            ratio: e.isIntersecting ? e.intersectionRatio : 0,
            top: e.boundingClientRect.top,
          });
        }
        const visible = [...seen.values()].filter((s) => s.ratio > 0);
        setActive((prev) => pickActiveSection(visible, prev));
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ids]);

  return active;
}

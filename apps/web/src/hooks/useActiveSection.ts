import { useEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { getActiveSection, setActiveSection, subscribeActiveSection } from '../lib/activeSection';
import { type SectionEntry, pickActiveSection } from '../lib/scroll';
import { NAV } from '../content/landing';

const EXTRA_IDS = ['hero', 'problema', 'demonstracao', 'cta'];

/** Observa as seções da landing e grava a mais visível no store. Retorna o id ativo. */
export function useActiveSection(): string | null {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const els = [...NAV.map((n) => n.id), ...EXTRA_IDS]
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
        // Só seções visíveis disputam; sem nenhuma visível, mantém a ativa anterior.
        const visible = [...seen.values()].filter((s) => s.ratio > 0);
        setActiveSection(pickActiveSection(visible, getActiveSection()));
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      setActiveSection(null);
    };
  }, [pathname]);

  return useSyncExternalStore(subscribeActiveSection, getActiveSection);
}

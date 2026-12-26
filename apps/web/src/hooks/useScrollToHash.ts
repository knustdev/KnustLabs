import { useEffect, useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

let previousPath: string | null = null;

/**
 * Scrolling (top, hash, back/forward) is <ScrollRestoration />'s job. This adds the two things it lacks:
 * smooth scroll for a hash on the same page (must run before it, so this renders first) and focus.
 */
export function useScrollToHash() {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();

  useLayoutEffect(() => {
    const smooth = !!hash && type !== 'POP' && previousPath === pathname;
    document.documentElement.toggleAttribute('data-smooth', smooth);
  }, [pathname, hash, key, type]);

  useEffect(() => {
    const moved = previousPath !== null && previousPath !== pathname;
    previousPath = pathname;
    if (hash) {
      let id = hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // Malformed escape in the hash: use it raw instead of crashing the route.
      }
      document.getElementById(id)?.focus({ preventScroll: true });
    } else if (moved) {
      document.getElementById('conteudo')?.focus({ preventScroll: true });
    }
  }, [pathname, hash, key]);
}

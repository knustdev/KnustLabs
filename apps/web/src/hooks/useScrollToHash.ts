import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Scrolls to the hash target, or to the top on route change. Smoothness follows CSS (off while motion is paused). */
export function useScrollToHash() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    if (hash) {
      let id = hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // Malformed escape in the hash: use it raw instead of crashing the route.
      }
      const el = document.getElementById(id);
      el?.scrollIntoView();
      el?.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash, key]);
}

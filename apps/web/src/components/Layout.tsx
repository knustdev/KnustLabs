import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useActiveSection } from '../hooks/useActiveSection';
import { useFaceStateSync } from '../hooks/useFaceStateSync';
import { useReveal } from '../hooks/useReveal';
import { Footer } from './Footer';
import { Header } from './Header';
import { HoloErrorBoundary } from './HoloErrorBoundary';
import { HoloStage } from './HoloStage';
import { ScrollProgress } from './ScrollProgress';
import { SystemIntro } from './SystemIntro';

/** Scrolls to the hash target, or to the top on route change. Motion follows CSS reduced-motion rules. */
function useScrollToHash() {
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

export function Layout() {
  useScrollToHash();
  useActiveSection();
  useFaceStateSync();
  const { pathname } = useLocation();
  useReveal(pathname);
  const isHome = pathname === '/';
  return (
    <>
      <a href="#conteudo" className="skip-link">
        Ir para o conteúdo
      </a>
      {isHome && <SystemIntro />}
      {isHome && (
        <HoloErrorBoundary>
          <HoloStage />
        </HoloErrorBoundary>
      )}
      <ScrollProgress />
      <Header />
      <main id="conteudo" tabIndex={-1} className="k-layer">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

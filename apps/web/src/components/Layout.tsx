import { useEffect, useState } from 'react';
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

interface NearDeps {
  observe?: typeof IntersectionObserver;
  raf?: (cb: () => void) => number;
  caf?: (id: number) => void;
  maxTries?: number;
  rootMargin?: string;
}

/**
 * Calls onNear once when the element found by find() is within rootMargin of the viewport.
 * Retries find() per frame (bounded) because the routed page may not be in the DOM yet.
 * Without IntersectionObserver or the element, calls onNear (safe: mount). Returns cleanup.
 */
export function watchNear(find: () => Element | null, onNear: () => void, deps: NearDeps = {}): () => void {
  const IO = 'observe' in deps ? deps.observe : typeof IntersectionObserver === 'undefined' ? undefined : IntersectionObserver;
  if (!IO) {
    onNear();
    return () => {};
  }
  const raf = deps.raf ?? ((cb) => requestAnimationFrame(cb));
  const caf = deps.caf ?? ((id) => cancelAnimationFrame(id));
  const maxTries = deps.maxTries ?? 60;
  let io: IntersectionObserver | undefined;
  let frame = 0;
  let tries = 0;
  let done = false;
  const fire = (): void => {
    if (done) return;
    done = true;
    io?.disconnect();
    onNear();
  };
  const attempt = (): void => {
    frame = 0;
    if (done) return;
    const el = find();
    if (el) {
      io = new IO(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) fire();
        },
        { rootMargin: deps.rootMargin ?? '100% 0px' },
      );
      io.observe(el);
    } else if (++tries >= maxTries) {
      fire();
    } else {
      frame = raf(attempt);
    }
  };
  attempt();
  return () => {
    done = true;
    if (frame) caf(frame);
    io?.disconnect();
  };
}

/** True once #hero-visual is about one viewport away; latched so the stage never unmounts on scroll. */
function useHoloNear(active: boolean, pathname: string): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!active || near) return;
    return watchNear(() => document.getElementById('hero-visual'), () => setNear(true));
  }, [active, near, pathname]);
  return near;
}

export function Layout() {
  useScrollToHash();
  useActiveSection();
  useFaceStateSync();
  const { pathname } = useLocation();
  useReveal(pathname);
  const isSetup = pathname === '/setup';
  const holoNear = useHoloNear(isSetup, pathname);
  return (
    <>
      <a href="#conteudo" className="skip-link">
        Ir para o conteúdo
      </a>
      {isSetup && <SystemIntro />}
      {isSetup && holoNear && (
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

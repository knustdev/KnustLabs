import { Outlet, ScrollRestoration, useLocation, type Location } from 'react-router-dom';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useScrollToHash } from '../hooks/useScrollToHash';
import { CookieBanner } from './CookieBanner';

function RouteEffects() {
  useScrollToHash();
  useScrollProgress(useLocation().pathname);
  return null;
}

/** Every full load has the key "default": without the address, it would restore the scroll saved on another page. */
export function scrollKey({ key, pathname, hash }: Pick<Location, 'key' | 'pathname' | 'hash'>): string {
  return key === 'default' ? pathname + hash : key;
}

/** One instance across the three layouts, so back/forward between them keeps the scroll position. */
export function RootLayout() {
  return (
    <>
      <Outlet />
      <CookieBanner />
      {/* Before ScrollRestoration: its layout effect must see data-smooth already set. */}
      <RouteEffects />
      <ScrollRestoration getKey={scrollKey} />
    </>
  );
}

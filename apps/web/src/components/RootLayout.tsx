import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useScrollToHash } from '../hooks/useScrollToHash';

function RouteEffects() {
  useScrollToHash();
  useScrollProgress(useLocation().pathname);
  return null;
}

/** One instance across the three layouts, so back/forward between them keeps the scroll position. */
export function RootLayout() {
  return (
    <>
      <Outlet />
      {/* Before ScrollRestoration: its layout effect must see data-smooth already set. */}
      <RouteEffects />
      <ScrollRestoration />
    </>
  );
}

import { SkipLink } from '../components/SkipLink';
import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useReveal } from '../hooks/useReveal';
import { LabsFooter } from './LabsFooter';
import { LabsHeader } from './LabsHeader';
import { SiteBackdrop } from './SiteBackdrop';
import './labs-shell.css';
import './labs-hero.css';
import './labs-catalog.css';
import './labs-theme.css';

export function LabsLayout() {
  const { pathname } = useLocation();
  useReveal(pathname);
  // The browser chrome follows the light pages; the other routes keep the value from index.html.
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) return;
    const before = meta.content;
    meta.content = getComputedStyle(document.documentElement).getPropertyValue('--lb-bg').trim();
    return () => {
      meta.content = before;
    };
  }, []);
  return (
    <div className="labs-home">
      <SiteBackdrop />
      <SkipLink target="conteudo" />
      <LabsHeader />
      <main id="conteudo" tabIndex={-1}>
        <Outlet />
      </main>
      <LabsFooter />
    </div>
  );
}

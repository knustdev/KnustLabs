import { SkipLink } from '../components/SkipLink';
import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { legacySetupTarget } from '../content/labs';
import { useReveal } from '../hooks/useReveal';
import { LabsFooter } from './LabsFooter';
import { LabsHeader } from './LabsHeader';
import { SiteBackdrop } from './SiteBackdrop';
import './labs-shell.css';
import './labs-hero.css';
import './labs-catalog.css';
import './labs-theme.css';

export function LabsLayout() {
  const { hash, pathname } = useLocation();
  useReveal(pathname);
  const navigate = useNavigate();
  useEffect(() => {
    const target = legacySetupTarget(hash);
    if (target) navigate(target, { replace: true });
  }, [hash, navigate]);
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

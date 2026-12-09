import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Wordmark } from '../components/Wordmark';
import { useReveal } from '../hooks/useReveal';
import { PORTAL_NAV } from './nav';
import { PortalDataProvider, usePortalData } from './usePortalData';
import './portal.css';

export function PortalSidebar({ onLogout, onNavigate, id }: { onLogout: () => void; onNavigate?: () => void; id?: string }) {
  return (
    <aside className="kp-sidebar" id={id}>
      <div className="kp-brand">
        <Wordmark />
        <p className="kp-product">Knust AI Setup</p>
      </div>
      <nav aria-label="Portal do cliente" className="kp-nav">
        <ul>
          {PORTAL_NAV.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.to === '/conta'} onClick={onNavigate} viewTransition className="kp-link ix-press">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {item.icon.map((d) => (
                    <path key={d} d={d} />
                  ))}
                </svg>
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="kp-sidebar-foot">
        <button type="button" className="kp-logout ix-press" onClick={onLogout}>
          Sair
        </button>
      </div>
    </aside>
  );
}

function Frame() {
  const { logout } = usePortalData();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  useReveal(pathname);

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.querySelector<HTMLElement>('#portal-sidebar .kp-link')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="kp-shell" data-open={open || undefined}>
      <a href="#portal-conteudo" className="skip-link">
        Ir para o conteúdo
      </a>
      <header className="kp-topbar">
        <button ref={toggleRef} type="button" className="kp-menu-btn ix-press" aria-expanded={open} aria-controls="portal-sidebar" onClick={() => setOpen((o) => !o)}>
          <span aria-hidden="true">☰</span> Menu
        </button>
      </header>
      <PortalSidebar id="portal-sidebar" onLogout={logout} onNavigate={() => setOpen(false)} />
      <div className="kp-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />
      <main id="portal-conteudo" ref={mainRef} tabIndex={-1} className="kp-main">
        <Outlet />
      </main>
    </div>
  );
}

export function PortalShell() {
  return (
    <PortalDataProvider>
      <Frame />
    </PortalDataProvider>
  );
}

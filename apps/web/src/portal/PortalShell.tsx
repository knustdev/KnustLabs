import { SkipLink } from '../components/SkipLink';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Wordmark } from '../components/Wordmark';
import { useReveal } from '../hooks/useReveal';
import { PortalTopbar } from './components/PortalTopbar';
import { ToastProvider } from '../components/Toast';
import { readCollapsed, writeCollapsed } from './collapse';
import { PORTAL_NAV_GROUPS } from './nav';
import { PortalDataProvider, usePortalData } from './usePortalData';
import './portal.css';
// Depois de portal.css: as regras escuras precisam vencer na mesma especificidade.
import './portal-dark.css';
// Linguagem visual da home (#15); vem por último.
import './portal-flow.css';
import { MotionToggle } from '../components/MotionToggle';
import { Tooltip } from './components/Tooltip';

const ICON_PROPS = { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export function PortalSidebar({
  onLogout,
  onNavigate,
  id,
  collapsed = false,
  onToggleCollapse,
  email,
}: {
  onLogout: () => void;
  onNavigate?: () => void;
  id?: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  email?: string;
}) {
  // Recolhida, a sidebar mostra só ícones: o rótulo vira balão ao lado.
  const tip = (text: string, control: ReactElement<{ 'aria-describedby'?: string }>) =>
    collapsed ? (
      <Tooltip text={text} side="right">
        {control}
      </Tooltip>
    ) : (
      control
    );
  return (
    <aside className="kp-sidebar" id={id} data-collapsed={collapsed || undefined}>
      <div className="kp-brand">
        <div className="kp-brand-mark">
          <Wordmark />
          <p className="kp-product">Knust AI Setup</p>
        </div>
        {onToggleCollapse && id && (
          <button type="button" className="kp-collapse ix-press" aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'} aria-expanded={!collapsed} aria-controls={id} onClick={onToggleCollapse}>
            <svg {...ICON_PROPS}>
              <path d="m15 6-6 6 6 6" />
            </svg>
          </button>
        )}
      </div>
      <nav aria-label="Portal do cliente" className="kp-nav">
        {PORTAL_NAV_GROUPS.map((group) => (
          <div key={group.title} className="kp-nav-group-block">
            <p className="kp-nav-group">{group.title}</p>
            <ul>
              {group.items.map((item) => (
                <li key={item.to}>
                  {tip(
                    item.label,
                    <NavLink to={item.to} end={item.to === '/conta'} onClick={onNavigate} viewTransition className="kp-link ix-press">
                      <svg {...ICON_PROPS}>
                        {item.icon.map((d) => (
                          <path key={d} d={d} />
                        ))}
                      </svg>
                      <span className="kp-label">{item.label}</span>
                    </NavLink>,
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="kp-sidebar-foot">
        {tip(
          email ?? 'Minha conta',
          <Link to="/conta/configuracoes" onClick={onNavigate} viewTransition aria-label={email ? `Minha conta: ${email}` : undefined} className="kp-profile ix-press">
            <svg {...ICON_PROPS}>
              <path d="M4 20a8 8 0 0 1 16 0" />
              <path d="M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0" />
            </svg>
            <span className="kp-label">{email ?? 'Minha conta'}</span>
          </Link>,
        )}
        {tip(
          'Sair',
          <button type="button" className="kp-logout ix-press" onClick={onLogout}>
            <svg {...ICON_PROPS}>
              <path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4" />
              <path d="M16 8l4 4-4 4M20 12H9" />
            </svg>
            <span className="kp-label">Sair</span>
          </button>,
        )}
      </div>
    </aside>
  );
}

function Frame() {
  const { logout, user } = usePortalData();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => readCollapsed());
  const toggleRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  useReveal(pathname);

  useEffect(() => {
    setOpen(false);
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

  const toggleCollapse = () =>
    setCollapsed((c) => {
      writeCollapsed(!c);
      return !c;
    });

  return (
    <div className="kp-shell" data-open={open || undefined} data-collapsed={collapsed || undefined}>
      <ToastProvider>
        <SkipLink target="portal-conteudo" />
        <PortalSidebar id="portal-sidebar" onLogout={logout} onNavigate={() => setOpen(false)} collapsed={collapsed} onToggleCollapse={toggleCollapse} email={user.status === 'ready' ? user.data.email : undefined} />
        <div className="kp-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />
        <div className="kp-body">
          <PortalTopbar
            onLogout={logout}
            menuButton={
              <button ref={toggleRef} type="button" className="kp-menu-btn ix-press" aria-expanded={open} aria-controls="portal-sidebar" onClick={() => setOpen((o) => !o)}>
                <svg {...ICON_PROPS}>
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                Menu
              </button>
            }
          />
          <main id="portal-conteudo" ref={mainRef} tabIndex={-1} className="kp-main">
            <Outlet />
          </main>
          <div className="kp-motion">
            <MotionToggle />
          </div>
        </div>
      </ToastProvider>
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

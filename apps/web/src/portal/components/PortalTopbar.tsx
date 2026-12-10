import { useId, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PORTAL_SEARCH_CATALOG } from '../nav';
import { Breadcrumbs } from './Breadcrumbs';
import { NotificationsPanel } from './NotificationsPanel';
import { PortalSearch } from './PortalSearch';
import { usePopover } from './usePopover';

const Icon = ({ d }: { d: string[] }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.map((p) => (
      <path key={p} d={p} />
    ))}
  </svg>
);

const BELL = ['M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8', 'M10 20a2 2 0 0 0 4 0'];
const GEAR = [
  'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
];
const SPARK = ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z'];

function Bell() {
  const { open, setOpen, rootRef, buttonRef } = usePopover();
  const id = useId();
  return (
    <div className="kp-popwrap" ref={rootRef}>
      <button ref={buttonRef} type="button" className="kp-iconbtn ix-press" aria-label="Notificações" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <Icon d={BELL} />
      </button>
      <div id={id} className="kp-pop" hidden={!open}>
        <NotificationsPanel items={[]} />
      </div>
    </div>
  );
}

function Profile({ email, onLogout }: { email?: string; onLogout: () => void }) {
  const { open, setOpen, rootRef, buttonRef } = usePopover();
  const id = useId();
  return (
    <div className="kp-popwrap" ref={rootRef}>
      <button ref={buttonRef} type="button" className="kp-account ix-press" aria-label="Menu da conta" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <span className="kp-avatar" aria-hidden="true">
          {(email?.trim()[0] ?? 'U').toUpperCase()}
        </span>
        <span className="kp-account-text">
          <span className="kp-account-name">Minha conta</span>
          {email && <span className="kp-account-mail">{email}</span>}
        </span>
      </button>
      <div id={id} className="kp-pop" hidden={!open}>
        <p className="kp-pop-title">{email ?? 'Minha conta'}</p>
        <button type="button" className="kp-logout ix-press" onClick={onLogout}>
          Sair
        </button>
      </div>
    </div>
  );
}

export function PortalTopbar({ menuButton, email, onLogout }: { menuButton?: ReactNode; email?: string; onLogout: () => void }) {
  const { pathname } = useLocation();
  return (
    <header className="kp-topbar">
      {menuButton}
      <Breadcrumbs pathname={pathname} />
      <PortalSearch catalog={PORTAL_SEARCH_CATALOG} />
      <div className="kp-top-actions">
        <Link to="/conta/assistente" viewTransition className="kp-assist ix-press">
          <Icon d={SPARK} />
          <span>Assistente</span>
        </Link>
        <Bell />
        <Link to="/conta/configuracoes" viewTransition className="kp-iconbtn ix-press" aria-label="Configurações">
          <Icon d={GEAR} />
        </Link>
        <Profile email={email} onLogout={onLogout} />
      </div>
    </header>
  );
}

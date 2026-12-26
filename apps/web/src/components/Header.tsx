import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { AppLink } from './AppLink';
import { NAV } from '../content/landing';
import { getActiveSection, subscribeActiveSection } from '../lib/activeSection';
import { buttonClasses } from './Button';
import { Wordmark } from './Wordmark';
import { Container } from './Container';
import './commercial-redesign.css';
import './site-shell.css';
import '../landing-header.css';
import { isMotionPaused } from '../lib/motion';

type MenuState = 'closed' | 'open' | 'closing';

export function Header() {
  const [menu, setMenu] = useState<MenuState>('closed');
  const open = menu === 'open';
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const { key } = useLocation();
  const active = useSyncExternalStore(subscribeActiveSection, getActiveSection);

  useEffect(() => {
    setMenu((state) => state === 'open' ? 'closing' : state);
  }, [key]);

  useEffect(() => {
    if (menu !== 'closing') return;
    // Keep the exit animation independent of focus or route changes.
    const timeout = window.setTimeout(() => {
      setMenu((state) => state === 'closing' ? 'closed' : state);
    }, isMotionPaused() ? 0 : 220);
    return () => window.clearTimeout(timeout);
  }, [menu]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenu('closing');
      toggleRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header
      onBlur={(event) => {
        if (open && !event.currentTarget.contains(event.relatedTarget)) setMenu('closing');
      }}
      className="site-header"
      data-solid={scrolled || menu !== 'closed'}
    >
      <Container className="site-header-inner">
        <Wordmark />
        <nav aria-label="Principal" className="site-nav hidden lg:flex">
          {NAV.map((n) => (
            <AppLink
              key={n.id}
              to={{ pathname: '/setup', hash: n.id }}
              aria-current={active === n.id ? 'location' : undefined}
              className="site-link"
            >
              {n.label}
            </AppLink>
          ))}
        </nav>
        <div className="site-header-tools">
          <span className="hidden lg:block">
            <AppLink to="/entrar" className="site-link">
              Entrar
            </AppLink>
          </span>
          <AppLink to={{ pathname: '/setup', hash: 'planos' }} className={buttonClasses({ className: 'site-cta max-sm:hidden whitespace-nowrap' })}>
            Ver planos
          </AppLink>
          <button
            ref={toggleRef}
            type="button"
            className="site-toggle inline-flex items-center justify-center lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMenu(open ? 'closing' : 'open')}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </Container>
      {menu !== 'closed' && (
        <nav
          id="menu-mobile"
          aria-label="Principal (mobile)"
          aria-hidden={!open || undefined}
          inert={!open}
          data-phase={menu}
          className="site-menu lg:hidden"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && event.animationName === 'site-menu-out') {
              setMenu((state) => state === 'closing' ? 'closed' : state);
            }
          }}
        >
          <Container className="site-menu-inner">
          <ul>
            {NAV.map((n) => (
              <li key={n.id}>
                <AppLink
                  to={{ pathname: '/setup', hash: n.id }}
                  onClick={() => setMenu('closing')}
                  aria-current={active === n.id ? 'location' : undefined}
                  className="site-menu-link"
                >
                  {n.label}
                </AppLink>
              </li>
            ))}
            <li>
              <AppLink to="/entrar" onClick={() => setMenu('closing')} className="site-menu-link">
                Entrar / Minha conta
              </AppLink>
            </li>
            <li className="site-menu-cta">
              <AppLink
                to={{ pathname: '/setup', hash: 'planos' }}
                onClick={() => setMenu('closing')}
                className={buttonClasses({ size: 'lg', fullWidth: true })}
              >
                Ver planos
              </AppLink>
            </li>
          </ul>
          </Container>
        </nav>
      )}
    </header>
  );
}

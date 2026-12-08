import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { NAV } from '../content/landing';
import { getActiveSection, subscribeActiveSection } from '../lib/activeSection';
import { buttonClasses } from './Button';
import { Wordmark } from './Wordmark';
import './commercial-redesign.css';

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
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220);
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
      className="k-header kn-header sticky top-0 z-50"
      data-solid={scrolled || menu !== 'closed'}
    >
      <div className="kn-header-inner">
        <Wordmark />
        <nav aria-label="Principal" className="hidden items-center gap-4 lg:flex xl:gap-7">
          {NAV.map((n) => (
            <Link
              key={n.id}
              to={{ pathname: '/', hash: n.id }}
              aria-current={active === n.id ? 'location' : undefined}
              className="k-nav-link kn-header-link"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="kn-header-tools">
          <span className="hidden lg:block">
            <Link to="/entrar" className="k-nav-link kn-header-link">
              Entrar
            </Link>
          </span>
          <Link to={{ pathname: '/', hash: 'planos' }} className={buttonClasses({ variant: 'secondary', className: 'kn-header-cta max-sm:hidden whitespace-nowrap' })}>
            Ver planos
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-hairline text-fg transition-colors duration-[var(--k-duration)] hover:border-accent lg:hidden"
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
      </div>
      {menu !== 'closed' && (
        <nav
          id="menu-mobile"
          aria-label="Principal (mobile)"
          aria-hidden={!open || undefined}
          inert={!open}
          data-phase={menu}
          className="kn-header-menu lg:hidden"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && event.animationName === 'kn-menu-out') {
              setMenu((state) => state === 'closing' ? 'closed' : state);
            }
          }}
        >
          <ul className="flex flex-col">
            {NAV.map((n) => (
              <li key={n.id}>
                <Link
                  to={{ pathname: '/', hash: n.id }}
                  onClick={() => setMenu('closing')}
                  aria-current={active === n.id ? 'location' : undefined}
                  className="kn-header-menu-link"
                >
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/entrar" onClick={() => setMenu('closing')} className="kn-header-menu-link">
                Entrar / Minha conta
              </Link>
            </li>
            <li className="pt-3">
              <Link
                to={{ pathname: '/', hash: 'planos' }}
                onClick={() => setMenu('closing')}
                className={buttonClasses({ size: 'lg', fullWidth: true })}
              >
                Ver planos
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}

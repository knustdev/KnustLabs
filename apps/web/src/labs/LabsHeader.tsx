import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LABS_CTA, LABS_NAV } from '../content/labs';

export type MenuState = 'closed' | 'open' | 'closing';
export type MenuEvent = 'toggle' | 'escape' | 'route' | 'blur' | 'link' | 'ended';

/** Pure menu state machine: closed -> open -> closing -> closed. */
export function nextMenuState(state: MenuState, event: MenuEvent): MenuState {
  switch (event) {
    case 'toggle':
      return state === 'open' ? 'closing' : 'open';
    case 'escape':
    case 'route':
    case 'blur':
    case 'link':
      return state === 'open' ? 'closing' : state;
    case 'ended':
      return state === 'closing' ? 'closed' : state;
  }
}

export function LabsHeader() {
  const [menu, setMenu] = useState<MenuState>('closed');
  const open = menu === 'open';
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const { key } = useLocation();

  useEffect(() => {
    setMenu((s) => nextMenuState(s, 'route'));
  }, [key]);

  useEffect(() => {
    if (menu !== 'closing') return;
    // Keep the exit independent of animation events, focus or route changes.
    const timeout = window.setTimeout(
      () => setMenu((s) => nextMenuState(s, 'ended')),
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220,
    );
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
      setMenu((s) => nextMenuState(s, 'escape'));
      toggleRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header
      className="lb-header"
      data-solid={scrolled || menu !== 'closed'}
      onBlur={(event) => {
        if (open && !event.currentTarget.contains(event.relatedTarget)) setMenu((s) => nextMenuState(s, 'blur'));
      }}
    >
      <div className="lb-header-inner">
        <Link to="/" className="lb-brand" aria-label="Knust Labs, página inicial">
          KNUST LABS
        </Link>
        <nav aria-label="Principal" className="lb-nav">
          {LABS_NAV.map((n) => (
            <Link key={n.to} to={n.to} className="lb-link">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="lb-tools">
          <Link to={LABS_CTA.to} className="lb-cta lb-cta-desktop">
            {LABS_CTA.label}
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="lb-toggle"
            aria-expanded={open}
            aria-controls="labs-menu"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMenu((s) => nextMenuState(s, 'toggle'))}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
      {menu !== 'closed' && (
        <nav
          id="labs-menu"
          aria-label="Principal (mobile)"
          aria-hidden={!open || undefined}
          inert={!open}
          data-phase={menu}
          className="lb-menu"
        >
          <ul>
            {LABS_NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} onClick={() => setMenu((s) => nextMenuState(s, 'link'))} className="lb-menu-link">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to={LABS_CTA.to} onClick={() => setMenu((s) => nextMenuState(s, 'link'))} className="lb-cta lb-cta-block">
                {LABS_CTA.label}
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}

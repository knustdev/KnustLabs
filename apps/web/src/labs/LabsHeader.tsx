import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AppLink } from '../components/AppLink';
import { LABS_CTA, LABS_HOME_CTA, LABS_NAV } from '../content/labs';
import { useLabsSection } from './useLabsSection';
import { isMotionPaused } from '../lib/motion';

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

const SECTION_IDS = LABS_NAV.filter((n) => n.to.startsWith('/#')).map((n) => n.to.slice(2));

/** Index of the nav item that points to the section, -1 when none (the Contato route has no section). */
export function navIndexOfSection(id: string | null): number {
  return id ? LABS_NAV.findIndex((n) => n.to === `/#${id}`) : -1;
}

/** Nav item under the indicator: hover wins over focus, focus over the active section. */
export function navIndicatorTarget(hover: number | null, focus: number | null, active: number | null): number | null {
  const pick = (i: number | null) => (i !== null && i >= 0 ? i : null);
  return pick(hover) ?? pick(focus) ?? pick(active);
}

export function LabsHeader() {
  const [menu, setMenu] = useState<MenuState>('closed');
  const open = menu === 'open';
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const { key, pathname } = useLocation();
  const cta = pathname === '/' ? LABS_HOME_CTA : LABS_CTA;
  const activeIndex = navIndexOfSection(useLabsSection(SECTION_IDS, pathname));
  const target = navIndicatorTarget(hover, focus, activeIndex);

  useEffect(() => {
    const place = () => {
      const ind = indRef.current;
      const link = target === null ? undefined : navRef.current?.querySelectorAll<HTMLElement>('.lb-link')[target];
      if (!ind || !link) return;
      ind.style.setProperty('--ix', `${link.offsetLeft}px`);
      ind.style.setProperty('--iw', `${link.offsetWidth}px`);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [target]);

  useEffect(() => {
    setMenu((s) => nextMenuState(s, 'route'));
  }, [key]);

  useEffect(() => {
    if (menu !== 'closing') return;
    // Keep the exit independent of animation events, focus or route changes.
    const timeout = window.setTimeout(
      () => setMenu((s) => nextMenuState(s, 'ended')),
      isMotionPaused() ? 0 : 220,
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
        <AppLink to="/" className="lb-brand" aria-label="Knust Labs, página inicial">
          KNUST LABS
        </AppLink>
        <nav aria-label="Principal" className="lb-nav" ref={navRef}>
          <span ref={indRef} className="lb-nav-ind" aria-hidden="true" data-visible={target !== null} />
          {LABS_NAV.map((n, i) => (
            <AppLink
              key={n.to}
              to={n.to}
              className="lb-link"
              aria-current={i === activeIndex ? 'location' : undefined}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setFocus(i)}
              onBlur={() => setFocus(null)}
            >
              {n.label}
            </AppLink>
          ))}
        </nav>
        <div className="lb-tools">
          <AppLink to={cta.to} className="lb-cta lb-cta-desktop">
            {cta.label}
          </AppLink>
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
                <AppLink to={n.to} onClick={() => setMenu((s) => nextMenuState(s, 'link'))} className="lb-menu-link">
                  {n.label}
                </AppLink>
              </li>
            ))}
            <li>
              <AppLink to={cta.to} onClick={() => setMenu((s) => nextMenuState(s, 'link'))} className="lb-cta lb-cta-block">
                {cta.label}
              </AppLink>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}

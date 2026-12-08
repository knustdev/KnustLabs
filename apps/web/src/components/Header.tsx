import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { NAV } from '../content/landing';
import { getActiveSection, subscribeActiveSection } from '../lib/activeSection';
import { buttonClasses } from './Button';
import { ThemeToggle } from './ThemeToggle';
import { Wordmark } from './Wordmark';

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const { key } = useLocation();
  const active = useSyncExternalStore(subscribeActiveSection, getActiveSection);

  useEffect(() => setOpen(false), [key]);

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
      setOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const linkClass =
    'k-nav-link whitespace-nowrap text-sm text-muted transition-colors duration-[var(--k-duration)] hover:text-fg focus-visible:text-fg';

  return (
    <header
      className={`k-header sticky top-0 z-50 border-b transition-[border-color,box-shadow] duration-[var(--k-duration)] ${
        scrolled || open ? 'border-hairline shadow-soft' : 'border-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Wordmark />
        <nav aria-label="Principal" className="hidden items-center gap-6 lg:flex xl:gap-8">
          {NAV.map((n) => (
            <Link
              key={n.id}
              to={{ pathname: '/', hash: n.id }}
              aria-current={active === n.id ? 'location' : undefined}
              className={linkClass}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-3">
          <ThemeToggle />
          <Link to={{ pathname: '/', hash: 'planos' }} className={buttonClasses({ className: 'hidden whitespace-nowrap sm:inline-flex' })}>
            Ver planos
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-glass transition-[border-color,transform] duration-[var(--k-duration)] hover:border-hud active:scale-95 lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav id="menu-mobile" aria-label="Principal (mobile)" className="border-t border-hairline px-6 py-4 lg:hidden">
          <ul className="flex flex-col">
            {NAV.map((n) => (
              <li key={n.id}>
                <Link
                  to={{ pathname: '/', hash: n.id }}
                  onClick={() => setOpen(false)}
                  aria-current={active === n.id ? 'location' : undefined}
                  className="block border-l border-transparent py-3 pl-4 text-base text-fg transition-colors aria-[current=location]:border-hud aria-[current=location]:text-hud"
                >
                  {n.label}
                </Link>
              </li>
            ))}
            <li className="pt-3">
              <Link
                to={{ pathname: '/', hash: 'planos' }}
                onClick={() => setOpen(false)}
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

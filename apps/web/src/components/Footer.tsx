import { Link } from 'react-router-dom';
import { FOOTER_LINKS, NAV } from '../content/landing';
import { Reveal } from './Reveal';
import { Wordmark } from './Wordmark';

const linkClass =
  'text-sm text-fg transition-colors duration-[var(--k-duration)] hover:text-hud focus-visible:text-hud';

export function Footer() {
  return (
    <footer className="k-layer k-divider k-scrim">
      <Reveal>
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Wordmark />
            <p className="mt-5 max-w-xs text-sm text-muted">
              Knust AI Setup é um produto da Knust Labs. Dados comerciais da empresa serão publicados aqui quando
              cadastrados.
            </p>
          </div>
          <nav aria-label="Rodapé: seções">
            <h2 className="k-label">Navegação</h2>
            <ul className="mt-5 space-y-3">
              {NAV.map((n) => (
                <li key={n.id}>
                  <Link to={{ pathname: '/', hash: n.id }} className={linkClass}>
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Rodapé: legal">
            <h2 className="k-label">Legal</h2>
            <ul className="mt-5 space-y-3">
              {FOOTER_LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className={linkClass}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </Reveal>
      <div className="border-t border-hairline py-6 text-center font-mono text-[11px] tracking-[0.18em] text-muted uppercase">
        © {new Date().getFullYear()} Knust Labs
      </div>
    </footer>
  );
}

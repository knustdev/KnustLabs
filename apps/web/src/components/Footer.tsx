import { Link } from 'react-router-dom';
import { FOOTER_LINKS, NAV } from '../content/landing';
import { Wordmark } from './Wordmark';

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-3">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-xs text-sm text-muted">
            Knust AI Setup é um produto da Knust Labs. Dados comerciais da empresa serão publicados aqui quando
            cadastrados.
          </p>
        </div>
        <nav aria-label="Rodapé: seções">
          <h2 className="text-xs tracking-[0.18em] text-muted uppercase">Navegação</h2>
          <ul className="mt-4 space-y-2">
            {NAV.map((n) => (
              <li key={n.id}>
                <Link to={{ pathname: '/', hash: n.id }} className="text-sm text-fg hover:text-accent">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Rodapé: legal">
          <h2 className="text-xs tracking-[0.18em] text-muted uppercase">Legal</h2>
          <ul className="mt-4 space-y-2">
            {FOOTER_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="text-sm text-fg hover:text-accent">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-line py-6 text-center text-xs text-muted">© {new Date().getFullYear()} Knust Labs</div>
    </footer>
  );
}

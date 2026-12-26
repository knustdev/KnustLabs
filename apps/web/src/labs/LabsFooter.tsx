import { Link } from 'react-router-dom';
import { MotionToggle } from '../components/MotionToggle';
import { FOOTER_LINKS } from '../content/landing';
import { LABS_NAV } from '../content/labs';

export function LabsFooter() {
  return (
    <footer className="lb-footer">
      <div className="lb-footer-inner">
        <div className="lb-footer-row">
          <Link to="/" className="lb-brand" aria-label="Knust Labs, página inicial">
            KNUST LABS
          </Link>
          <nav aria-label="Rodapé: seções">
            <ul className="lb-footer-list">
              {LABS_NAV.map((n) => (
                <li key={n.to}>
                  <Link to={n.to} className="lb-link">{n.label}</Link>
                </li>
              ))}
              <li>
                <Link to="/setup" className="lb-link">Knust AI Setup</Link>
              </li>
            </ul>
          </nav>
        </div>
        {/* TODO(dono): redes sociais oficiais ainda não definidas; não inventar links. */}
        <div className="lb-footer-row">
          <nav aria-label="Rodapé: legal">
            <ul className="lb-footer-list">
              {FOOTER_LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="lb-link lb-link-quiet">{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <MotionToggle />
          <span className="lb-footer-copy">© {new Date().getFullYear()} Knust Labs</span>
        </div>
      </div>
    </footer>
  );
}

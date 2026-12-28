import { AppLink } from '../components/AppLink';
import { CookiePreferencesButton } from '../components/CookieBanner';
import { MotionToggle } from '../components/MotionToggle';
import { FOOTER_LINKS } from '../content/landing';
import { LABS_NAV } from '../content/labs';

export function LabsFooter() {
  return (
    <footer className="lb-footer">
      <div className="lb-footer-inner">
        <div className="lb-footer-row">
          <AppLink to="/" className="lb-brand" aria-label="Knust Labs, página inicial">
            KNUST LABS
          </AppLink>
          <nav aria-label="Rodapé: seções">
            <ul className="lb-footer-list">
              {LABS_NAV.map((n) => (
                <li key={n.to}>
                  <AppLink to={n.to} className="lb-link">{n.label}</AppLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        {/* TODO(dono): redes sociais oficiais ainda não definidas; não inventar links. */}
        <div className="lb-footer-row">
          <nav aria-label="Rodapé: legal">
            <ul className="lb-footer-list">
              {FOOTER_LINKS.filter((l) => l.to !== '/entrar').map((l) => (
                <li key={l.to}>
                  <AppLink to={l.to} className="lb-link lb-link-quiet">{l.label}</AppLink>
                </li>
              ))}
            </ul>
          </nav>
          <MotionToggle />
          <CookiePreferencesButton />
          <span className="lb-footer-copy">© {new Date().getFullYear()} Knust Labs</span>
        </div>
        {/* CC BY 4.0 requires author, link, licence and notice of changes (docs/ASSETS.md). */}
        <p className="lb-footer-copy">
          Modelo 3D:{' '}
          <a className="lb-link" href="https://sketchfab.com/3d-models/macbook-pro-13-inch-2020-efab224280fd4c3993c808107f7c0b38">
            Macbook Pro 13 inch 2020
          </a>{' '}
          de timblewee,{' '}
          <a className="lb-link" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, modificado.
        </p>
      </div>
    </footer>
  );
}

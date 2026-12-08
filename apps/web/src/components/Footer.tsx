import { Link } from 'react-router-dom';
import { FOOTER_LINKS, NAV } from '../content/landing';
import { Wordmark } from './Wordmark';

export function Footer() {
  return (
    <footer className="k-layer kn-footer">
      <div className="kn-footer-grid">
        <div>
          <Wordmark />
          <p className="kn-footer-description">
            A Knust Labs desenvolve sistemas, automações e ferramentas para quem constrói software.
          </p>
        </div>
        <nav aria-label="Rodapé: seções" className="kn-footer-nav">
          <h2>Explore</h2>
          <ul>
            {NAV.map((item) => (
              <li key={item.id}>
                <Link to={{ pathname: '/', hash: item.id }}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Rodapé: legal" className="kn-footer-nav">
          <h2>Informações</h2>
          <ul>
            {FOOTER_LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="kn-footer-bottom">
        <span>© {new Date().getFullYear()} Knust Labs</span>
        <span>Knust AI Setup</span>
        <span>
          Modelo 3D: Human Base Meshes, Blender Studio (Dan Ulrich),{' '}
          <a href="https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br" target="_blank" rel="noopener noreferrer">
            CC0
          </a>
          , modificado
        </span>
      </div>
    </footer>
  );
}

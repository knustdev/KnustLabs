import { FOOTER_LINKS, NAV } from '../content/landing';
import { AppLink } from './AppLink';
import { buttonClasses } from './Button';
import { Container } from './Container';
import { CookiePreferencesButton } from './CookieBanner';
import { MotionToggle } from './MotionToggle';
import { Wordmark } from './Wordmark';
import { Heading, TextLink } from './Typography';
import './site-shell.css';

export function Footer() {
  return (
    <footer className="k-layer site-foot">
      <Container>
        <div className="site-foot-top">
          <p className="site-foot-claim">Estrutura para quem constrói software com IA.</p>
          <AppLink to="/setup#planos" className={buttonClasses({ size: 'lg' })}>Ver planos</AppLink>
        </div>
        <div className="site-foot-grid">
          <div className="site-foot-brand">
            <Wordmark />
            <p className="site-footer-description">
              A Knust Labs desenvolve sistemas, automações e ferramentas para quem constrói software.
            </p>
          </div>
          <nav aria-label="Rodapé: seções">
            <Heading level={2} size="sm" className="site-footer-title">Explore</Heading>
            <ul>
              {NAV.map((item) => (
                <li key={item.id}>
                  <TextLink to={`/setup#${item.id}`}>{item.label}</TextLink>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Rodapé: legal">
            <Heading level={2} size="sm" className="site-footer-title">Informações</Heading>
            <ul>
              {FOOTER_LINKS.map((link) => (
                <li key={link.to}>
                  <TextLink to={link.to}>{link.label}</TextLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="site-footer-bottom">
          <span>© {new Date().getFullYear()} Knust Labs</span>
          <span>Knust AI Setup</span>
          <MotionToggle />
          <CookiePreferencesButton />
          <span>
            Modelo 3D: Human Base Meshes, Blender Studio (Dan Ulrich),{' '}
            <TextLink href="https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br">CC0</TextLink>, modificado
          </span>
        </div>
      </Container>
    </footer>
  );
}

import { FOOTER_LINKS, NAV } from '../content/landing';
import { Col, Container, Grid } from './Container';
import { Wordmark } from './Wordmark';
import { Heading, TextLink } from './Typography';
import './site-shell.css';

export function Footer() {
  return (
    <footer className="k-layer site-footer">
      <Container>
        <Grid>
          <Col lg={6}>
            <Wordmark />
            <p className="site-footer-description">
              A Knust Labs desenvolve sistemas, automações e ferramentas para quem constrói software.
            </p>
          </Col>
          <Col as="nav" aria-label="Rodapé: seções" md={6} lg={3}>
            <Heading level={2} size="sm" className="site-footer-title">Explore</Heading>
            <ul>
              {NAV.map((item) => (
                <li key={item.id}>
                  <TextLink to={`/#${item.id}`}>{item.label}</TextLink>
                </li>
              ))}
            </ul>
          </Col>
          <Col as="nav" aria-label="Rodapé: legal" md={6} lg={3}>
            <Heading level={2} size="sm" className="site-footer-title">Informações</Heading>
            <ul>
              {FOOTER_LINKS.map((link) => (
                <li key={link.to}>
                  <TextLink to={link.to}>{link.label}</TextLink>
                </li>
              ))}
            </ul>
          </Col>
        </Grid>
        <div className="site-footer-bottom">
          <span>© {new Date().getFullYear()} Knust Labs</span>
          <span>Knust AI Setup</span>
          <span>
            Modelo 3D: Human Base Meshes, Blender Studio (Dan Ulrich),{' '}
            <TextLink href="https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br">CC0</TextLink>, modificado
          </span>
        </div>
      </Container>
    </footer>
  );
}

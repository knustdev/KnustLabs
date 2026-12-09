import { Container } from '../components/Container';
import { KnustMark } from '../components/Logo';
import { Eyebrow, Heading, TextLink } from '../components/Typography';

export function NotFound() {
  return (
    <div className="site-page">
      <Container>
        <section className="site-prose site-404">
          <KnustMark className="site-404-mark" />
          <p className="site-404-code" aria-hidden="true">404</p>
          <Eyebrow>Erro 404</Eyebrow>
          <Heading level={1}>Página não encontrada</Heading>
          <p>O endereço não existe ou foi movido.</p>
          <p className="site-back">
            <TextLink to="/">Voltar ao início</TextLink>
          </p>
        </section>
      </Container>
    </div>
  );
}

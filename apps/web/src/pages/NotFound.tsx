import { Container } from '../components/Container';
import { Eyebrow, Heading, TextLink } from '../components/Typography';

export function NotFound() {
  return (
    <div className="site-page">
      <Container>
        <section className="site-prose">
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

import { Container } from '../components/Container';
import { NavLink } from 'react-router-dom';
import { Heading, TextLink } from '../components/Typography';

const DOCS = {
  termos: { title: 'Termos de uso', doc: 'Os termos de uso' },
  privacidade: { title: 'Política de privacidade', doc: 'A política de privacidade' },
  cancelamento: { title: 'Política de cancelamento', doc: 'A política de cancelamento' },
  reembolso: { title: 'Política de reembolso', doc: 'A política de reembolso' },
} as const;

export function Legal({ kind }: { kind: keyof typeof DOCS }) {
  const { title, doc } = DOCS[kind];
  return (
    <div className="site-page">
      <Container>
        <div className="legal-layout">
          <nav aria-label="Documentos legais" className="legal-toc">
            <p className="legal-toc-title">Documentos</p>
            {(Object.keys(DOCS) as (keyof typeof DOCS)[]).map((k) => (
              <NavLink key={k} to={`/${k}`} className="legal-toc-link">{DOCS[k].title}</NavLink>
            ))}
          </nav>
          <article className="site-prose">
            <Heading level={1}>{title}</Heading>
            <p>
              {doc} do Knust AI Setup está pendente de definição pela Knust Labs e será publicada antes da abertura das vendas. Enquanto isso, nenhuma condição aqui descrita vale como compromisso.
            </p>
            <p className="site-back">
              <TextLink to="/">Voltar ao início</TextLink>
            </p>
          </article>
        </div>
      </Container>
    </div>
  );
}

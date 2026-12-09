import { Link } from 'react-router-dom';
import { getSession } from '../../lib/auth';
import { AssistantChat } from '../assistant/AssistantChat';
import { AssistantHistory } from '../assistant/AssistantHistory';
import { Callout } from '../components/Callout';
import { PageHeader } from '../components/PageHeader';
import './Assistant.css';

export const RELATED_DOCS = [
  { to: '/conta/instalacao', label: 'Instalação', hint: 'Passo a passo por ferramenta' },
  { to: '/conta/tutoriais', label: 'Tutoriais', hint: 'Guias em texto e vídeo' },
  { to: '/conta/produto', label: 'Meu produto', hint: 'Requisitos e versões' },
  { to: '/conta/suporte', label: 'Suporte', hint: 'Fale com uma pessoa' },
] as const;

export function Assistant({ fetchImpl }: { fetchImpl?: typeof fetch } = {}) {
  const token = getSession()?.token ?? null;
  return (
    <>
      <PageHeader
        title="Assistente IA"
        description="Tire dúvidas sobre instalação, downloads e configuração. As respostas vêm do serviço do assistente; nada é inventado aqui."
      />
      <div className="as-layout">
        <div className="as-main">
          <AssistantChat token={token} fetchImpl={fetchImpl} />
        </div>
        <aside className="as-side" aria-label="Apoio ao assistente">
          <section className="kp-surface kp-surface--secondary as-panel" aria-labelledby="as-hist">
            <h2 id="as-hist" className="as-h">Histórico</h2>
            <AssistantHistory token={token} fetchImpl={fetchImpl} />
          </section>
          <section className="kp-surface kp-surface--main as-panel" aria-labelledby="as-docs">
            <h2 id="as-docs" className="as-h">Documentação relacionada</h2>
            <ul className="as-docs">
              {RELATED_DOCS.map((d) => (
                <li key={d.to}>
                  <Link to={d.to}>{d.label}</Link>
                  <span>{d.hint}</span>
                </li>
              ))}
            </ul>
          </section>
          <Callout tone="help" title="Quando falar com uma pessoa">
            Para cobrança, licença ou erros que persistem, abra um chamado no <Link to="/conta/suporte">Suporte</Link>. O assistente não altera sua conta.
          </Callout>
        </aside>
      </div>
    </>
  );
}

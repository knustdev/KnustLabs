import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Disclosure } from '../../components/Disclosure';
import { StatusBadge } from '../../components/StatusBadge';
import { AssistantDock } from '../assistant/AssistantDock';
import { Callout } from '../components/Callout';
import { PageHeader } from '../components/PageHeader';
import './Support.css';

export interface FaqEntry {
  id: string;
  q: string;
  a: string;
  /** Página interna para aprofundar a resposta. */
  to?: string;
}

export const FAQ: readonly FaqEntry[] = [
  { id: 'copias', q: 'Quantas cópias posso baixar?', a: 'Até 5 cópias por dia. Ao atingir o limite, tente novamente no dia seguinte.' },
  { id: 'acesso', q: 'Quando meu acesso é liberado?', a: 'Depois da confirmação do pagamento. A confirmação pode levar alguns minutos.' },
  {
    id: 'instalar',
    q: 'Onde vejo como instalar?',
    a: 'Na página Instalação. O passo a passo ainda está em preparação.',
    to: '/conta/instalacao',
  },
];

const CATEGORIES = [
  { to: '/conta/instalacao', title: 'Instalação', text: 'Passo a passo para instalar o Knust AI Setup.' },
  { to: '/conta/downloads', title: 'Download', text: 'Baixe os arquivos liberados para a sua conta.' },
  { to: '/conta/licenca', title: 'Licença', text: 'Veja os detalhes da sua licença.' },
  { to: '/conta/assinatura', title: 'Cobrança', text: 'Veja a assinatura e a cobrança.' },
  { to: '/conta/assistente', title: 'Assistente', text: 'Tire dúvidas rápidas com o assistente.' },
  { to: '/conta/configuracoes', title: 'Conta', text: 'Dados e configurações da sua conta.' },
] as const;

const DOCS = [
  { to: '/termos', title: 'Termos' },
  { to: '/privacidade', title: 'Privacidade' },
  { to: '/cancelamento', title: 'Cancelamento' },
  { to: '/reembolso', title: 'Reembolso' },
] as const;

const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Every word of the query must appear in the question or answer. Case and accents ignored. */
export function filterFaq(query: string, items: readonly FaqEntry[]): readonly FaqEntry[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return items;
  return items.filter((item) => {
    const haystack = normalize(`${item.q} ${item.a}`);
    return terms.every((term) => haystack.includes(term));
  });
}

export function FaqBody({ query }: { query: string }) {
  const items = filterFaq(query, FAQ);
  if (items.length === 0) {
    return <p className="kp-support-note">Nenhuma pergunta encontrada para essa busca. Tente outros termos ou use o Assistente.</p>;
  }
  return (
    <Disclosure
      items={items.map((item) => ({
        id: item.id,
        title: item.q,
        content: (
          <p>
            {item.a}
            {item.to && (
              <>
                {' '}
                <Link to={item.to}>Abrir página</Link>
              </>
            )}
          </p>
        ),
      }))}
    />
  );
}

export function Support() {
  const [query, setQuery] = useState('');
  return (
    <>
      <PageHeader title="Suporte" description="Ajuda com a sua conta e com o Knust AI Setup." />
      <div className="kp-support-page">
        <section className="kp-card" aria-labelledby="support-help">
          <h2 id="support-help" className="kp-support-h2">
            Central de ajuda
          </h2>
          <ul className="kp-support-cats">
            {CATEGORIES.map((c) => (
              <li key={c.to}>
                <Link to={c.to} className="kp-surface kp-surface--main kp-support-cat">
                  <span className="kp-support-cat-title">{c.title}</span>
                  <span className="kp-support-note">{c.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="kp-card" aria-labelledby="support-faq">
          <h2 id="support-faq" className="kp-support-h2">
            Perguntas frequentes
          </h2>
          <div role="search" className="kp-support-search">
            <label htmlFor="support-faq-search">Buscar nas perguntas</label>
            <input
              id="support-faq-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ex.: cópias, pagamento"
            />
          </div>
          <FaqBody query={query} />
        </section>

        <section className="kp-card" aria-labelledby="support-tickets">
          <h2 id="support-tickets" className="kp-support-h2">
            Chamados em breve
          </h2>
          <div className="kp-surface kp-surface--help kp-support-tickets">
            <p className="kp-support-item-row">
              <span>Abrir chamado</span>
              <StatusBadge status="indisponivel" />
            </p>
            <p className="kp-support-item-row">
              <span>Meus chamados e histórico</span>
              <StatusBadge status="indisponivel" />
            </p>
          </div>
          <p className="kp-support-note">
            A abertura de chamados ainda não está disponível nesta área. Para dúvidas agora, use o <Link to="/conta/assistente">Assistente</Link>.
          </p>
        </section>

        <section className="kp-card" aria-labelledby="support-status">
          <h2 id="support-status" className="kp-support-h2">
            Status
          </h2>
          <Callout tone="info">Ainda não há indicadores de status disponíveis nesta área.</Callout>
        </section>

        <section className="kp-card" aria-labelledby="support-docs">
          <h2 id="support-docs" className="kp-support-h2">
            Documentos de suporte
          </h2>
          <ul className="kp-support-docs">
            {DOCS.map((d) => (
              <li key={d.to}>
                <Link to={d.to}>{d.title}</Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="kp-card" aria-labelledby="support-channel">
          <h2 id="support-channel" className="kp-support-h2">
            Canal de contato
          </h2>
          <p className="kp-support-note">Canal de contato ainda não definido. Ele será informado nesta área.</p>
        </section>
      </div>
      <AssistantDock />
    </>
  );
}

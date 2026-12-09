import { Link } from 'react-router-dom';
import { AssistantDock } from '../assistant/AssistantDock';
import { PageHeader } from '../components/PageHeader';
import './Support.css';

const FAQ = [
  {
    q: 'Quantas cópias posso baixar?',
    a: 'Até 5 cópias por dia. Ao atingir o limite, tente novamente no dia seguinte.',
  },
  {
    q: 'Quando meu acesso é liberado?',
    a: 'Depois da confirmação do pagamento. A confirmação pode levar alguns minutos.',
  },
  {
    q: 'Onde vejo como instalar?',
    a: null,
  },
];

export function Support() {
  return (
    <>
      <PageHeader title="Suporte" description="Ajuda com a sua conta e com o Knust AI Setup." />
      <div className="kp-support-page">
        <section className="kp-card" aria-labelledby="support-channel">
          <h2 id="support-channel" className="kp-support-h2">
            Canal de contato
          </h2>
          <p className="kp-support-note">Canal de contato ainda não definido. Ele será informado nesta área.</p>
        </section>
        <section className="kp-card" aria-labelledby="support-faq">
          <h2 id="support-faq" className="kp-support-h2">
            Perguntas frequentes
          </h2>
          <div className="kp-support-faq">
            {FAQ.map((item) => (
              <details key={item.q} className="kp-support-item">
                <summary>{item.q}</summary>
                <p>
                  {item.a ?? (
                    <>
                      Na página <Link to="/conta/instalacao">Instalação</Link>. O passo a passo ainda está em preparação.
                    </>
                  )}
                </p>
              </details>
            ))}
          </div>
        </section>
        <section className="kp-card" aria-labelledby="support-tickets">
          <h2 id="support-tickets" className="kp-support-h2">
            Chamados em breve
          </h2>
          <p className="kp-support-note">A abertura de chamados ainda não está disponível nesta área.</p>
          <p className="kp-support-note">
            Para dúvidas agora, use o <Link to="/conta/assistente">Assistente</Link>.
          </p>
        </section>
      </div>
      <AssistantDock />
    </>
  );
}

import { type CSSProperties, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Accordion } from '../components/Accordion';
import { buttonClasses } from '../components/Button';
import { Counter } from '../components/Counter';
import { ExploreSetup } from '../components/ExploreSetup';
import { HoloFallback } from '../components/HoloFallback';
import { PlanCards } from '../components/PlanCards';
import { Reveal } from '../components/Reveal';
import { StatusBadge } from '../components/StatusBadge';
import { StatusHud } from '../components/StatusHud';
import { Timeline } from '../components/Timeline';
import { FAQ, FEATURES, HERO, PROBLEMS, PRODUCT, PRODUCT_STATS, RESOURCE_CARDS, RESOURCES_SECTION, SETUP_DETAILS, STEPS, TRUST } from '../content/landing';
import { useCursorGlow } from '../hooks/useCursorGlow';
import '../landing-redesign.css';
import '../landing-sections.css';
import '../landing-details.css';

function SectionHead({ id, label, title, intro }: { id: string; label: string; title: string; intro?: string }) {
  return (
    <div className="landing-section-head">
      <p className="landing-kicker">{label}</p>
      <h2 id={id} className="landing-display">{title}</h2>
      {intro && <p className="landing-section-intro">{intro}</p>}
    </div>
  );
}

const ICON_PATHS = [
  <>{/* agentes: tres nos ligados */}<circle cx="12" cy="6" r="2.5" /><circle cx="6" cy="17" r="2.5" /><circle cx="18" cy="17" r="2.5" /><path d="M10.8 8.2 7.2 14.8M13.2 8.2l3.6 6.6M8.5 17h7" /></>,
  <>{/* skills: raio */}<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" /></>,
  <>{/* regras: lista marcada */}<path d="M9 6h11M9 12h11M9 18h11" /><path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2" /></>,
  <>{/* roteador: bifurcacao */}<circle cx="5" cy="12" r="2" /><circle cx="19" cy="6" r="2" /><circle cx="19" cy="18" r="2" /><path d="M7 12h3c3 0 3-6 7-6M10 12c4 0 4 6 7 6" /></>,
  <>{/* memoria: cofre/livro */}<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" /><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 8h6" /></>,
  <>{/* monitor: medidor + ponte */}<path d="M4 16a8 8 0 1 1 16 0" /><path d="m12 16 4-5" /><path d="M3 20h4m10 0h4M7 20h10" /></>,
] as const;

function ResourceIcon({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ICON_PATHS[index]}
    </svg>
  );
}

const TRUST_ICONS = [
  <>{/* backup: arquivo com seta de retorno */}<path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M12 17v-5m0 0-2 2m2-2 2 2" /></>,
  <>{/* titular: etiqueta */}<path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1.2" /></>,
  <>{/* segredos: cadeado */}<rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  <>{/* distribuicao: escudo */}<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z" /><path d="m9 12 2 2 4-4" /></>,
  <>{/* pagamentos: cartao */}<rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h3" /></>,
] as const;

function TrustIcon({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {TRUST_ICONS[index]}
    </svg>
  );
}

function Arrow({ down = false }: { down?: boolean }) {
  return <span aria-hidden="true" className="landing-arrow">{down ? '↓' : '↗'}</span>;
}

export function Landing() {
  const root = useRef<HTMLDivElement>(null);
  useCursorGlow(root);
  return (
    <div className="landing" ref={root}>
      <section id="hero" tabIndex={-1} aria-labelledby="hero-title" className="k-hero landing-hero">
        <div className="landing-wrap landing-hero-grid">
          <div className="landing-hero-copy">
            <p className="landing-kicker rise">Knust Labs <span aria-hidden="true">/</span> Knust AI Setup</p>
            <h1 id="hero-title" className="landing-display rise rise-2">
              {HERO.title} <em>{HERO.emphasis}</em>
            </h1>
            <p className="landing-hero-intro rise rise-3">{HERO.subtitle}</p>
            <div className="landing-hero-actions rise rise-4">
              <Link to={{ pathname: '/', hash: 'produto' }} className={buttonClasses({ size: 'lg' })}>
                Conhecer o Knust AI Setup <Arrow />
              </Link>
              <Link to={{ pathname: '/', hash: 'recursos' }} className="landing-text-link">
                Explorar recursos <Arrow down />
              </Link>
            </div>
            <p className="landing-hero-note rise rise-4">{HERO.tagline}</p>
          </div>
          <div className="landing-hero-frame" aria-hidden="true">
            <div className="landing-frame-top">
              <span className="landing-frame-mono">Inteligência digital</span>
              <span className="landing-frame-mark">K /</span>
            </div>
            <div id="hero-visual" className="landing-hero-visual">
              <HoloFallback />
            </div>
            <div className="landing-frame-bottom">
              <span className="landing-frame-mono">Knust Labs</span>
              <StatusHud />
            </div>
          </div>
        </div>
      </section>

      <section id="problema" tabIndex={-1} aria-labelledby="problema-title" className="landing-section landing-problem">
        <div className="landing-wrap">
          <Reveal>
            <SectionHead
              id="problema-title"
              label="O problema"
              title="Uma boa ferramenta ainda precisa de estrutura."
              intro="Quando cada projeto começa com instruções diferentes, organizar o ambiente vira parte do trabalho de novo."
            />
          </Reveal>
          <ul className="landing-problem-cols">
            {PROBLEMS.map(({ title, description }, index) => (
              <li key={title} className="landing-problem-slot" data-glow>
                <Reveal className="landing-problem-item" style={{ '--i': index } as CSSProperties}>
                  <span className="landing-problem-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="produto" tabIndex={-1} aria-labelledby="produto-title" className="landing-section landing-product">
        <div className="landing-wrap">
          <div className="landing-split landing-product-main">
            <Reveal>
              <SectionHead id="produto-title" label="O produto" title={PRODUCT.title} />
              <div className="landing-prose">
                {PRODUCT.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </div>
              <dl className="landing-stats">
                {PRODUCT_STATS.map(({ value, label }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd><Counter value={value} /></dd>
                  </div>
                ))}
              </dl>
              <Link to={{ pathname: '/', hash: 'demonstracao' }} className="landing-text-link">
                Ver como o pacote se organiza <Arrow down />
              </Link>
            </Reveal>
            <Reveal style={{ '--i': 1 } as CSSProperties}>
              <aside className="landing-pack" aria-label="Componentes do pacote" data-glow>
                <div className="landing-pack-bar">
                  <span>Pacote</span>
                  <span>Knust AI Setup</span>
                </div>
                <ul>
                  {FEATURES.map(({ title, status }, index) => (
                    <li key={title} data-status={status}>
                      <span className="landing-pack-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                      <span className="landing-pack-name">{title}</span>
                      <StatusBadge status={status} />
                    </li>
                  ))}
                </ul>
              </aside>
            </Reveal>
          </div>
          <Reveal>
            <div className="landing-audience">
              <div>
                <p className="landing-kicker">Para quem é</p>
                <h3>Para quem constrói software com IA.</h3>
              </div>
              <ul>{PRODUCT.audience.map((item) => <li key={item}>{item}</li>)}</ul>
              <div className="landing-tool-list" aria-label="Ferramentas compatíveis">
                <span>Claude Code</span><span>Codex</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="recursos" tabIndex={-1} aria-labelledby="recursos-title" className="landing-section landing-features">
        <div className="landing-wrap">
          <Reveal>
            <SectionHead
              id="recursos-title"
              label={RESOURCES_SECTION.eyebrow}
              title={RESOURCES_SECTION.title}
              intro={RESOURCES_SECTION.description}
            />
          </Reveal>
          <div className="landing-resource-grid">
            {RESOURCE_CARDS.map(({ title, description, benefit }, index) => (
              <Reveal key={title} className="landing-resource-slot" style={{ '--i': index } as CSSProperties}>
                <article className="landing-resource" data-glow>
                  <span className="landing-resource-icon"><ResourceIcon index={index} /></span>
                  <h3>{title}</h3>
                  <p className="landing-resource-text">{description}</p>
                  <p className="landing-resource-benefit">{benefit}</p>
                  <span className="landing-resource-pulse" aria-hidden="true" />
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="demonstracao" tabIndex={-1} aria-labelledby="demonstracao-title" className="landing-section landing-demo">
        <div className="landing-wrap landing-split landing-demo-split">
          <Reveal>
            <SectionHead
              id="demonstracao-title"
              label="Explore o pacote"
              title="Veja a estrutura por dentro."
              intro="Escolha agentes, skills ou memória para ver exemplos de onde cada parte fica e como ela ajuda no dia a dia."
            />
          </Reveal>
          <Reveal style={{ '--i': 1 } as CSSProperties}><ExploreSetup /></Reveal>
        </div>
      </section>

      <section id="como-funciona" tabIndex={-1} aria-labelledby="como-title" className="landing-section landing-how">
        <div className="landing-wrap landing-split landing-how-split">
          <Reveal className="landing-how-head">
            <SectionHead
              id="como-title"
              label="Como funciona"
              title="Da escolha do plano à primeira instalação."
              intro="O instalador já faz parte do pacote. A jornada de contratação, acesso e download pela plataforma ainda está em desenvolvimento."
            />
          </Reveal>
          <Timeline steps={STEPS} />
        </div>
      </section>

      <section id="detalhes" tabIndex={-1} aria-labelledby="detalhes-title" className="landing-section landing-details">
        <div className="landing-wrap">
          <Reveal>
            <SectionHead
              id="detalhes-title"
              label="Detalhes do Setup"
              title="O que você precisa saber antes de contratar."
              intro={SETUP_DETAILS.planUnlocks}
            />
          </Reveal>
          <Reveal>
            <div className="landing-details-grid">
              <article className="landing-details-card">
                <h3>Requisitos</h3>
                <ul>{SETUP_DETAILS.requirements.map((r) => <li key={r}>{r}</li>)}</ul>
              </article>
              <article className="landing-details-card">
                <h3>Como funciona a instalação</h3>
                <ul>{SETUP_DETAILS.install.map((r) => <li key={r}>{r}</li>)}</ul>
              </article>
              <article className="landing-details-card">
                <h3>Ainda em definição</h3>
                <ul>
                  {SETUP_DETAILS.policies.map((p) => (
                    <li key={p.title}>
                      <strong>{p.title}.</strong> {p.text}
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="planos" tabIndex={-1} aria-labelledby="planos-title" className="landing-section landing-plans">
        <div className="landing-wrap">
          <Reveal className="landing-plan-heading">
            <SectionHead
              id="planos-title"
              label="Planos"
              title="Mensal, anual ou vitalício"
              intro="Compare as três modalidades. O pagamento é processado pela Stripe."
            />
          </Reveal>
          <Reveal><PlanCards /></Reveal>
        </div>
      </section>

      <section id="seguranca" tabIndex={-1} aria-labelledby="seguranca-title" className="landing-section landing-trust">
        <div className="landing-wrap">
          <Reveal>
            <SectionHead
              id="seguranca-title"
              label="Confiança e segurança"
              title="Saiba o que o pacote já oferece."
              intro="O instalador faz backup antes de alterar arquivos, e as regras do pacote orientam os agentes a proteger segredos."
            />
          </Reveal>
          <ul className="landing-trust-grid">
            {TRUST.map(({ title, description, status }, index) => (
              <li key={title} className="landing-trust-slot" data-glow>
                <Reveal className="landing-trust-item" style={{ '--i': index } as CSSProperties}>
                  <span className="landing-resource-icon"><TrustIcon index={index} /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  {status === 'planejado' && <StatusBadge status={status} />}
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="faq" tabIndex={-1} aria-labelledby="faq-title" className="landing-section landing-faq">
        <div className="landing-wrap landing-split">
          <Reveal className="landing-faq-head"><SectionHead id="faq-title" label="FAQ" title="Perguntas frequentes" /></Reveal>
          <Reveal style={{ '--i': 1 } as CSSProperties}><Accordion items={FAQ} /></Reveal>
        </div>
      </section>

      <section id="cta" tabIndex={-1} aria-labelledby="cta-title" className="landing-section landing-close">
        <div className="landing-wrap">
          <Reveal>
            <div className="landing-close-inner">
              <span className="landing-close-glow" aria-hidden="true" />
              <span className="landing-close-orbit" aria-hidden="true" />
              <p className="landing-kicker">Knust AI Setup</p>
              <h2 id="cta-title" className="landing-display">Uma estrutura melhor transforma sua forma de desenvolver.</h2>
              <p>Conheça o Knust AI Setup e leve mais organização ao seu ambiente de desenvolvimento com inteligência artificial.</p>
              <div className="landing-close-actions">
                <Link to={{ pathname: '/', hash: 'produto' }} className={buttonClasses({ size: 'lg' })}>
                  Quero conhecer o Setup <Arrow />
                </Link>
                <Link to={{ pathname: '/', hash: 'planos' }} className="landing-text-link">
                  Ver modalidades de assinatura <Arrow />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

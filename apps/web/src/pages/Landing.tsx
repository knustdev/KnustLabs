import { useLayoutEffect, useRef } from 'react';
import { AppLink } from '../components/AppLink';
import { buttonClasses } from '../components/Button';
import { Card } from '../components/Card';
import { Container } from '../components/Container';
import { Disclosure } from '../components/Disclosure';
import { ExploreSetup } from '../components/ExploreSetup';
import { HoloFallback } from '../components/HoloFallback';
import { PlanCards } from '../components/PlanCards';
import { StatusBadge } from '../components/StatusBadge';
import { StatusHud } from '../components/StatusHud';
import { Eyebrow, Heading, TextLink } from '../components/Typography';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePointerGlow } from '../hooks/usePointerGlow';
import { GlobeStage } from '../landing/globe/GlobeStage';
import { ABOUT, ARC, BENEFITS_SECTION, CREDIBILITY, EDITORIAL, FAQ, FEATURES, HERO, HERO_BAR, HERO_CARDS, PROBLEMS, PRODUCT, PRODUCT_STATS, RESOURCE_CARDS, RESOURCES_SECTION, RESULTS, SETUP_DETAILS, STATS_NOTES, STEPS, TRUST } from '../content/landing';
import { ArcDiagram, DotField, SolutionArt } from '../landing/sections/Art';
import '../landing.css';
import '../landing-v2.css';
import '../landing-dark.css';
import '../landing-hero.css';
import '../landing/sections/sections.css';
import '../landing/setup.css';

const pad = (n: number) => String(n).padStart(2, '0');

function Head({ id, eyebrow, title, intro, center = false }: { id: string; eyebrow: string; title: string; intro?: string; center?: boolean }) {
  return (
    <div className={center ? 'lp2-head lp2-head--center' : 'lp2-head'} data-reveal>
      <Eyebrow>{eyebrow}</Eyebrow>
      <Heading level={2} size="xl" id={id}>{title}</Heading>
      {intro && <p className="lp2-lede">{intro}</p>}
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

export function Landing() {
  const rootRef = useRef<HTMLDivElement>(null);
  usePointerGlow(rootRef);
  useDocumentTitle('Knust AI Setup | Ambiente de desenvolvimento com IA organizado', false);
  useLayoutEffect(() => {
    document.documentElement.dataset.scene = 'dark';
    return () => {
      delete document.documentElement.dataset.scene;
    };
  }, []);
  return (
    <div className="lp" ref={rootRef}>
      <section id="hero" tabIndex={-1} aria-labelledby="hero-title" className="lp2-hero">
        <Container>
          <div className="lp2-hero-grid">
            <div className="lp2-hero-copy">
              <p className="lp2-hero-pill" data-enter="1">{HERO.kicker}</p>
              <Heading level={1} size="display" id="hero-title" data-enter="2" className="lp2-hero-title">
                {HERO.title} <span className="lp2-hero-em">{HERO.emphasis}</span>
              </Heading>
              <p className="lp2-hero-intro" data-enter="3">{HERO.subtitle}</p>
              <div className="lp2-hero-cta" data-enter="4">
                <AppLink to="/setup#planos" className={buttonClasses({ size: 'lg', className: 'lp2-btn' })}>Ver planos <span aria-hidden="true">→</span></AppLink>
                <AppLink to="/setup#recursos" className={buttonClasses({ size: 'lg', variant: 'secondary', className: 'lp2-btn' })}>Conhecer o Setup</AppLink>
              </div>
            </div>
            <div className="lp2-hero-stage" data-enter="4">
              <GlobeStage />
            </div>
          </div>
          <div className="lp2-hero-cards" data-enter="4">
            {HERO_CARDS.map(({ title, text, target }, index) => (
              <AppLink key={title} to={{ pathname: '/setup', hash: target }} className="lp2-hcard" data-glow>
                <span className="lp2-hcard-icon"><ResourceIcon index={index} /></span>
                <strong>{title}</strong>
                <span className="lp2-hcard-text">{text}</span>
                <span className="lp2-hcard-arrow" aria-hidden="true">→</span>
              </AppLink>
            ))}
          </div>
          <ul className="lp2-hero-bar" aria-label="Resumo do pacote">
            {HERO_BAR.map(({ label, value }) => (
              <li key={label} className={value === undefined ? 'lp2-hero-bar-note' : undefined}>
                {value !== undefined && <b>{value}</b>}
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="cred-t" className="lps lps-cred">
        <Container>
          <div className="lps-panel lps-cred-panel" data-reveal>
            <div>
              <Eyebrow>{CREDIBILITY.eyebrow}</Eyebrow>
              <Heading level={2} size="lg" id="cred-t">{CREDIBILITY.title}</Heading>
              <p className="lps-lede">{CREDIBILITY.text}</p>
            </div>
            <ul className="lps-chips" aria-label="Funciona com">
              {CREDIBILITY.chips.map((chip) => <li key={chip}>{chip}</li>)}
            </ul>
          </div>
        </Container>
      </section>

      <section aria-label="Indicadores do pacote" className="lps lps-stats">
        <Container>
          <dl className="lps-stat-grid" data-reveal-group>
            {PRODUCT_STATS.map(({ value, label }, index) => (
              <div key={label} className="lps-stat" data-reveal>
                <dt>{label}</dt>
                <dd><b>{value}</b><span>{STATS_NOTES[index]}</span></dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <section id="problema" tabIndex={-1} aria-labelledby="problema-t" className="lp2-band lp2-band--wine">
        <Container>
          <div className="lp2-statement" data-reveal>
            <Eyebrow>O problema</Eyebrow>
            <Heading level={2} size="xl" id="problema-t">Uma boa ferramenta ainda precisa de estrutura.</Heading>
            <p className="lp2-lede">Quando cada projeto começa com instruções diferentes, organizar o ambiente vira parte do trabalho de novo.</p>
          </div>
          <ol className="lp2-triple" data-reveal-group>
            {PROBLEMS.map(({ title, description }, index) => (
              <li key={title} data-reveal>
                <span className="lp2-num" aria-hidden="true">{pad(index + 1)}</span>
                <Heading level={3} size="md">{title}</Heading>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section id="produto" tabIndex={-1} aria-labelledby="produto-t" className="lp2-band">
        <Container>
          <div className="lp2-split">
            <div className="lp2-split-side">
              <Head id="produto-t" eyebrow="Produto" title={PRODUCT.title} />
              <div className="lp2-prose" data-reveal>
                {PRODUCT.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </div>
              <p data-reveal><TextLink to="/setup#demonstracao">{ABOUT.cta}</TextLink></p>
              <DotField />
            </div>
            <div className="lp2-split-main">
              <Card as="aside" aria-label="Componentes do pacote" className="lp2-pack" data-reveal>
                <p className="lp2-pack-title">No pacote</p>
                <ul>
                  {FEATURES.map(({ title, status }, index) => (
                    <li key={title}>
                      <span className="lp2-num lp2-num--sm" aria-hidden="true">{pad(index + 1)}</span>
                      <span className="lp2-pack-name">{title}</span>
                      <StatusBadge status={status} />
                    </li>
                  ))}
                </ul>
              </Card>
              <div className="lp2-audience" data-reveal>
                <Heading level={3} size="md">Para quem constrói software com IA.</Heading>
                <ul>{PRODUCT.audience.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section id="recursos" tabIndex={-1} aria-labelledby="recursos-t" className="lp2-band lp2-band--tint">
        <Container>
          <Head id="recursos-t" center eyebrow={RESOURCES_SECTION.eyebrow} title={RESOURCES_SECTION.title} intro={RESOURCES_SECTION.description} />
          <div className="lps-solutions" data-reveal-group>
            {RESOURCE_CARDS.slice(0, 3).map(({ title, description, benefit, status }, index) => (
              <article key={title} className={`lps-panel lps-sol lps-sol--${index + 1}`} data-reveal data-glow>
                <SolutionArt index={index} />
                <div className="lps-sol-body">
                  <Heading level={3} size="md">{title}</Heading>
                  <p>{description}</p>
                  <p className="lps-sol-benefit">{benefit}</p>
                  {status === 'planejado' && <StatusBadge status={status} />}
                </div>
              </article>
            ))}
          </div>
          <ul className="lps-also" aria-label="Também no pacote" data-reveal-group>
            {RESOURCE_CARDS.slice(3).map(({ title, description, status }, index) => (
              <li key={title} data-reveal>
                <span className="lps-also-icon"><ResourceIcon index={index + 3} /></span>
                <div>
                  <Heading level={3} size="sm">{title}</Heading>
                  <p>{description}</p>
                  {status === 'planejado' && <StatusBadge status={status} />}
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="arc-t" className="lps lps-arc">
        <Container>
          <ArcDiagram nodes={ARC.nodes} />
          <Heading level={2} size="lg" id="arc-t" className="lps-arc-title" data-reveal>{ARC.statement}</Heading>
          <Eyebrow>{BENEFITS_SECTION.eyebrow}</Eyebrow>
          <p className="lps-arc-sub" data-reveal>{BENEFITS_SECTION.title}</p>
          <ul className="lps-benefits" data-reveal-group>
            {RESOURCE_CARDS.map(({ title, benefit, status }, index) => (
              <li key={title} data-reveal>
                <span className="lps-benefit-icon"><ResourceIcon index={index} /></span>
                <strong className="lps-benefit-title">{title}</strong>
                <p>{benefit}</p>
                {status === 'planejado' && <StatusBadge status={status} />}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section id="demonstracao" tabIndex={-1} aria-labelledby="demo-t" className="lp2-band">
        <Container>
          <Head
            id="demo-t"
            center
            eyebrow="Demonstração"
            title="Veja a estrutura por dentro."
            intro="Escolha agentes, skills ou memória para ver exemplos de onde cada parte fica e como ela ajuda no dia a dia."
          />
          <div className="lp2-demo-split" data-reveal>
            <div className="lp2-demo-main"><ExploreSetup /></div>
            <div className="lp2-visor" aria-hidden="true">
              <div id="hero-visual" className="lp-hero-visual lp2-visor-stage">
                <HoloFallback />
              </div>
              <div className="lp2-stage-hud"><StatusHud /></div>
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="res-t" className="lps lps-results">
        <Container>
          <Head id="res-t" center eyebrow={RESULTS.eyebrow} title={RESULTS.title} intro={RESULTS.intro} />
          <ul className="lps-result-grid" data-reveal-group>
            {RESULTS.items.map(({ title, text }, index) => (
              <li key={title} className="lps-panel" data-reveal data-glow>
                <span className="lp2-num" aria-hidden="true">{pad(index + 1)}</span>
                <Heading level={3} size="md">{title}</Heading>
                <p>{text}</p>
              </li>
            ))}
          </ul>
          <p className="lps-center" data-reveal><TextLink to="/setup#demonstracao">Ver a demonstração</TextLink></p>
        </Container>
      </section>

      <section id="como-funciona" tabIndex={-1} aria-labelledby="como-t" className="lp2-band lp2-band--tint">
        <Container>
          <div className="lp2-split">
            <div className="lp2-split-side lp2-sticky">
              <Head
                id="como-t"
                eyebrow="Como funciona"
                title="Da escolha do plano à primeira instalação."
                intro="O instalador já faz parte do pacote. A jornada de contratação, acesso e download pela plataforma ainda está em desenvolvimento."
              />
            </div>
            <ol className="lp2-steps" data-reveal-group>
              {STEPS.map(({ title, description, status }, index) => (
                <li key={title} data-reveal>
                  <span className="lp2-step-n" aria-hidden="true">{index + 1}</span>
                  <div>
                    <Heading level={3} size="md">{title}</Heading>
                    <p>{description}</p>
                    <StatusBadge status={status} />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      <section id="detalhes" tabIndex={-1} aria-labelledby="detalhes-t" className="lp2-band">
        <Container>
          <Head id="detalhes-t" eyebrow="Detalhes do Setup" title="O que você precisa saber antes de contratar." intro={SETUP_DETAILS.planUnlocks} />
          <div className="lp2-cols" data-reveal-group>
            <article data-reveal>
              <Heading level={3} size="md">Requisitos</Heading>
              <ul>{SETUP_DETAILS.requirements.map((r) => <li key={r}>{r}</li>)}</ul>
            </article>
            <article data-reveal>
              <Heading level={3} size="md">Como funciona a instalação</Heading>
              <ul>{SETUP_DETAILS.install.map((r) => <li key={r}>{r}</li>)}</ul>
            </article>
            <article data-reveal>
              <Heading level={3} size="md">Ainda em definição</Heading>
              <ul>
                {SETUP_DETAILS.policies.map((p) => (
                  <li key={p.title}><strong>{p.title}.</strong> {p.text}</li>
                ))}
              </ul>
            </article>
          </div>
        </Container>
      </section>

      <section id="planos" tabIndex={-1} aria-labelledby="planos-t" className="lp2-band lp2-band--tint">
        <Container>
          <Head id="planos-t" center eyebrow="Planos" title="Mensal, anual ou vitalício" intro="Compare as três modalidades. O pagamento é processado pela Stripe." />
          <PlanCards />
        </Container>
      </section>

      <section id="seguranca" tabIndex={-1} aria-labelledby="seg-t" className="lp2-band">
        <Container>
          <Head
            id="seg-t"
            center
            eyebrow="Segurança"
            title="Saiba o que o pacote já oferece."
            intro="O instalador faz backup antes de alterar arquivos, e as regras do pacote orientam os agentes a proteger segredos."
          />
          <ul className="lp2-trust" data-reveal-group>
            {TRUST.map(({ title, description, status }) => (
              <li key={title} data-reveal>
                <svg className="lp2-check" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" /><path d="m9 12 2 2 4-4" /></svg>
                <Heading level={3} size="md">{title}</Heading>
                <p>{description}</p>
                {status === 'planejado' && <StatusBadge status={status} />}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section id="faq" tabIndex={-1} aria-labelledby="faq-t" className="lp2-band lp2-band--tint">
        <Container>
          <div className="lp2-split">
            <div className="lp2-split-side lp2-sticky">
              <Head id="faq-t" eyebrow="FAQ" title="Perguntas frequentes" intro="Não achou o que procurava? Veja os termos e as políticas no rodapé." />
            </div>
            <div className="lp2-split-main" data-reveal>
              <Disclosure items={FAQ.map(({ id, question, answer }) => ({ id, title: question, content: answer }))} />
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="ed-t" className="lps lps-editorial">
        <Container>
          <div className="lps-panel lps-editorial-panel" data-reveal>
            <div>
              <Eyebrow>{EDITORIAL.eyebrow}</Eyebrow>
              <Heading level={2} size="lg" id="ed-t">{EDITORIAL.title}</Heading>
              <p className="lps-lede">{EDITORIAL.text}</p>
            </div>
            <div className="lps-editorial-links">
              <TextLink to="/setup#recursos">Ver recursos</TextLink>
              <TextLink to="/setup#demonstracao">Ver a demonstração</TextLink>
            </div>
          </div>
        </Container>
      </section>

      <section id="cta" tabIndex={-1} aria-labelledby="cta-t" className="lp2-band lp2-band--wine lp2-cta">
        <Container>
          <div className="lp2-statement lp2-statement--center" data-reveal>
            <Eyebrow>Knust AI Setup</Eyebrow>
            <Heading level={2} size="display" id="cta-t">Uma estrutura melhor transforma sua forma de desenvolver.</Heading>
            <p className="lp2-lede">Conheça o Knust AI Setup e leve mais organização ao seu ambiente de desenvolvimento com inteligência artificial.</p>
            <div className="lp2-actions">
              <AppLink to="/setup#planos" className={buttonClasses({ size: 'lg', variant: 'secondary' })}>Ver planos</AppLink>
              <TextLink to="/setup#demonstracao">Ver a demonstração</TextLink>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}

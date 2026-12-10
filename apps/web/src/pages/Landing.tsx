import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../components/Badge';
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
import { FAQ, FEATURES, HERO, PROBLEMS, PRODUCT, PRODUCT_STATS, RESOURCE_CARDS, RESOURCES_SECTION, SETUP_DETAILS, STEPS, TRUST } from '../content/landing';
import '../landing.css';
import '../landing-v2.css';
import '../landing-dark.css';

const PILLARS = [
  'Oito agentes com funções separadas, da organização à validação.',
  'Oito skills para entregar, planejar, revisar e triar.',
  'Regras de código, segurança e custo com rubricas de nota.',
  'Escolhe skill, agente e modelo de cada pedido.',
] as const;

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
  useEffect(() => {
    document.documentElement.dataset.scene = 'dark';
    return () => {
      delete document.documentElement.dataset.scene;
    };
  }, []);
  return (
    <div className="lp">
      <section id="hero" tabIndex={-1} aria-labelledby="hero-title" className="lp2-hero">
        <div className="lp2-scene" aria-hidden="true"><i className="lp2-beam" /><i className="lp2-bokeh" /></div>
        <Container>
          <div className="lp2-hero-copy">
            <p className="lp2-kicker" data-enter="1"><span aria-hidden="true" />Knust AI Setup<span aria-hidden="true" /></p>
            <Heading level={1} size="display" id="hero-title" data-enter="2" className="lp2-hero-title">
              {HERO.title} <span className="lp2-hero-em">{HERO.emphasis}</span>
            </Heading>
            <p className="lp2-hero-intro" data-enter="3">{HERO.subtitle}</p>
          </div>
          <div className="lp2-hero-cta" data-enter="4">
            <Link to="/#planos" className={buttonClasses({ size: 'lg' })}>Ver planos</Link>
            <Link to="/#produto" className={buttonClasses({ size: 'lg', variant: 'secondary' })}>Conhecer o Setup</Link>
          </div>
          <div className="lp2-laptop" data-enter="4">
            <div className="lp2-lid" aria-hidden="true">
              <div className="lp2-screen-body">
                <div id="hero-visual" className="lp-hero-visual lp2-stage-visual">
                  <HoloFallback />
                </div>
                <div className="lp2-float lp2-float--a">
                  <span>Pacote</span>
                  <strong>8 agentes</strong>
                  <span>8 skills especializadas</span>
                </div>
                <div className="lp2-float lp2-float--b">
                  <span>Instalador</span>
                  <strong>Backup antes de alterar</strong>
                  <span>Claude Code, Codex ou ambos</span>
                </div>
                <div className="lp2-stage-hud"><StatusHud /></div>
              </div>
            </div>
            <div className="lp2-base" aria-hidden="true" />
          </div>
          <p className="lp2-trusted">Compatível com <Badge>Claude Code</Badge> <Badge>Codex</Badge></p>
        </Container>
      </section>

      <section aria-label="Pilares do pacote" className="lp2-pillars">
        <Container>
          <ul className="lp2-glass-grid" data-reveal-group>
            {RESOURCE_CARDS.slice(0, 4).map(({ title }, index) => (
              <li key={title} data-reveal className={index === 1 ? 'lp2-glass lp2-glass--hot' : 'lp2-glass'}>
                <span className="lp2-glass-icon"><ResourceIcon index={index} /></span>
                <Heading level={3} size="md">{title}</Heading>
                <p>{PILLARS[index]}</p>
                <span className="lp2-dots" aria-hidden="true"><i /><i /><i /></span>
              </li>
            ))}
          </ul>
          <div className="lp2-numbers" data-reveal>
            <dl>
              {PRODUCT_STATS.map(({ value, label }) => (
                <div key={label}>
                  <dd>{value}</dd>
                  <dt>{label}</dt>
                </div>
              ))}
            </dl>
            <Link to="/#planos" className={buttonClasses({ size: 'lg' }) + ' lp2-pill'}>Ver planos <span aria-hidden="true">→</span></Link>
          </div>
          <p className="lp2-tagline" data-reveal><span aria-hidden="true" />Organizado · Configurado · Pronto para trabalhar<span aria-hidden="true" /></p>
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
              <p data-reveal><TextLink to="/#demonstracao">Ver como o pacote se organiza</TextLink></p>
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
          <div className="lp2-bento" data-reveal-group>
            {RESOURCE_CARDS.map(({ title, description, benefit }, index) => (
              <Card key={title} as="article" className={`lp2-tile lp2-tile--${index + 1}`} data-reveal>
                <span className="lp2-tile-icon"><ResourceIcon index={index} /></span>
                <Heading level={3} size="md">{title}</Heading>
                <p>{description}</p>
                <p className="lp2-tile-benefit">{benefit}</p>
              </Card>
            ))}
          </div>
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
          <div className="lp2-demo" data-reveal>
            <ExploreSetup />
          </div>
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

      <section id="cta" tabIndex={-1} aria-labelledby="cta-t" className="lp2-band lp2-band--wine lp2-cta">
        <Container>
          <div className="lp2-statement lp2-statement--center" data-reveal>
            <Eyebrow>Knust AI Setup</Eyebrow>
            <Heading level={2} size="display" id="cta-t">Uma estrutura melhor transforma sua forma de desenvolver.</Heading>
            <p className="lp2-lede">Conheça o Knust AI Setup e leve mais organização ao seu ambiente de desenvolvimento com inteligência artificial.</p>
            <div className="lp2-actions">
              <Link to="/#planos" className={buttonClasses({ size: 'lg', variant: 'secondary' })}>Ver planos</Link>
              <TextLink to="/#produto">Conhecer o Setup</TextLink>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}

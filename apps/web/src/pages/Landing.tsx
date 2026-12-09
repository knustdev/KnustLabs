import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { buttonClasses } from '../components/Button';
import { Card } from '../components/Card';
import { Col, Container, Grid } from '../components/Container';
import { Disclosure } from '../components/Disclosure';
import { ExploreSetup } from '../components/ExploreSetup';
import { HoloFallback } from '../components/HoloFallback';
import { PlanCards } from '../components/PlanCards';
import { Ruler } from '../components/Ruler';
import { Section } from '../components/Section';
import { StatusBadge } from '../components/StatusBadge';
import { StatusHud } from '../components/StatusHud';
import { Timeline } from '../components/Timeline';
import { Eyebrow, Heading, TextLink } from '../components/Typography';
import { FAQ, FEATURES, HERO, PROBLEMS, PRODUCT, PRODUCT_STATS, RESOURCE_CARDS, RESOURCES_SECTION, SETUP_DETAILS, STEPS, TRUST } from '../content/landing';
import '../landing.css';

const pad = (n: number) => String(n).padStart(2, '0');

function Band({ alt = false, children }: { alt?: boolean; children: ReactNode }) {
  return (
    <div className={alt ? 'lp-band lp-band--alt' : 'lp-band'}>
      <Container>{children}</Container>
    </div>
  );
}

function Head({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="lp-head" data-reveal>
      <Heading level={2} size="xl">{title}</Heading>
      {intro && <p className="lp-lede">{intro}</p>}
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
  return (
    <div className="lp">
      <section id="hero" tabIndex={-1} aria-labelledby="hero-title" className="lp-hero">
        <Container>
          <Grid className="lp-hero-grid">
            <Col lg={6} className="lp-hero-copy">
              <Eyebrow data-enter="1">Knust Labs / Knust AI Setup</Eyebrow>
              <Heading level={1} size="display" id="hero-title" data-enter="2" className="lp-hero-title">
                {HERO.title} <span className="lp-hero-em">{HERO.emphasis}</span>
              </Heading>
              <p className="lp-hero-intro" data-enter="3">{HERO.subtitle}</p>
              <div className="lp-actions" data-enter="4">
                <Link to="/#produto" className={buttonClasses({ size: 'lg' })}>
                  Conhecer o Knust AI Setup
                </Link>
                <TextLink to="/#recursos">Explorar recursos</TextLink>
              </div>
              <dl className="lp-readout">
                <div>
                  <dt className="lp-mono">Ferramentas</dt>
                  <dd>Claude Code, Codex ou ambos</dd>
                </div>
                <div>
                  <dt className="lp-mono">Instalação</dt>
                  <dd>Backup antes de alterar arquivos</dd>
                </div>
              </dl>
              <p className="lp-hero-note">{HERO.tagline}</p>
            </Col>
            <Col lg={6} aria-hidden="true">
              <div className="lp-frame" data-enter="3">
                <div className="lp-frame-bar">
                  <span className="lp-mono">Fig. 01 / Inteligência digital</span>
                  <span className="lp-frame-mark">K /</span>
                </div>
                <Ruler />
                <div id="hero-visual" className="lp-hero-visual">
                  <HoloFallback />
                </div>
                <div className="lp-frame-bar lp-frame-bar--end">
                  <span className="lp-mono">Knust Labs</span>
                  <StatusHud />
                </div>
              </div>
            </Col>
          </Grid>
        </Container>
      </section>

      <Band>
        <Section id="problema" tabIndex={-1} index={1} label="Problema">
          <Grid>
            <Col lg={4}>
              <Head
                title="Uma boa ferramenta ainda precisa de estrutura."
                intro="Quando cada projeto começa com instruções diferentes, organizar o ambiente vira parte do trabalho de novo."
              />
            </Col>
            <Col lg={8}>
              <ol className="lp-rows" data-reveal-group>
                {PROBLEMS.map(({ title, description }, index) => (
                  <li key={title} className="lp-row" data-reveal>
                    <span className="lp-mono lp-row-n" aria-hidden="true">{pad(index + 1)}</span>
                    <div className="lp-row-body">
                      <Heading level={3} size="md">{title}</Heading>
                      <p>{description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Col>
          </Grid>
        </Section>
      </Band>

      <Band alt>
        <Section id="produto" tabIndex={-1} index={2} label="Produto">
          <Grid>
            <Col lg={5}>
              <Head title={PRODUCT.title} />
              <div className="lp-prose">
                {PRODUCT.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </div>
              <dl className="lp-stats" data-reveal>
                {PRODUCT_STATS.map(({ value, label }) => (
                  <div key={label}>
                    <dt className="lp-mono">{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="lp-below">
                <TextLink to="/#demonstracao">Ver como o pacote se organiza</TextLink>
              </p>
            </Col>
            <Col lg={7}>
              <Card as="aside" flush aria-label="Componentes do pacote" className="lp-pack" data-reveal>
                <div className="lp-pack-bar lp-mono">
                  <span>Pacote</span>
                  <span>Knust AI Setup</span>
                </div>
                <ul>
                  {FEATURES.map(({ title, status }, index) => (
                    <li key={title}>
                      <span className="lp-mono" aria-hidden="true">{pad(index + 1)}</span>
                      <span className="lp-pack-name">{title}</span>
                      <StatusBadge status={status} />
                    </li>
                  ))}
                </ul>
              </Card>
            </Col>
          </Grid>
          <div className="lp-audience">
            <div>
              <Eyebrow>Para quem é</Eyebrow>
              <Heading level={3} size="md">Para quem constrói software com IA.</Heading>
            </div>
            <ul>{PRODUCT.audience.map((item) => <li key={item}>{item}</li>)}</ul>
            <div className="lp-tools" aria-label="Ferramentas compatíveis">
              <Badge>Claude Code</Badge>
              <Badge>Codex</Badge>
            </div>
          </div>
        </Section>
      </Band>

      <Band>
        <Section id="recursos" tabIndex={-1} index={3} label={RESOURCES_SECTION.eyebrow}>
          <Grid>
            <Col lg={7}>
              <Head title={RESOURCES_SECTION.title} intro={RESOURCES_SECTION.description} />
            </Col>
            {RESOURCE_CARDS.map(({ title, description, benefit }, index) => (
              <Col key={title} md={6} lg={4}>
                <Card as="article" className="lp-resource" data-reveal>
                  <div className="lp-resource-top">
                    <ResourceIcon index={index} />
                    <span className="lp-mono" aria-hidden="true">R{pad(index + 1)}</span>
                  </div>
                  <Heading level={3} size="md">{title}</Heading>
                  <p className="lp-resource-text">{description}</p>
                  <p className="lp-resource-benefit">{benefit}</p>
                </Card>
              </Col>
            ))}
          </Grid>
        </Section>
      </Band>

      <Band alt>
        <Section id="demonstracao" tabIndex={-1} index={4} label="Demonstração">
          <Grid>
            <Col lg={7}>
              <Head
                title="Veja a estrutura por dentro."
                intro="Escolha agentes, skills ou memória para ver exemplos de onde cada parte fica e como ela ajuda no dia a dia."
              />
            </Col>
            <Col>
              <ExploreSetup />
            </Col>
          </Grid>
        </Section>
      </Band>

      <Band>
        <Section id="como-funciona" tabIndex={-1} index={5} label="Como funciona">
          <Grid>
            <Col lg={7}>
              <Head
                title="Da escolha do plano à primeira instalação."
                intro="O instalador já faz parte do pacote. A jornada de contratação, acesso e download pela plataforma ainda está em desenvolvimento."
              />
            </Col>
            <Col>
              <Timeline steps={STEPS} />
            </Col>
          </Grid>
        </Section>
      </Band>

      <Band alt>
        <Section id="detalhes" tabIndex={-1} index={6} label="Detalhes do Setup">
          <Grid>
            <Col lg={7}>
              <Head title="O que você precisa saber antes de contratar." intro={SETUP_DETAILS.planUnlocks} />
            </Col>
            <Col md={6} lg={4}>
              <Card variant="panel" as="article" className="lp-details-card" data-reveal>
                <Heading level={3} size="md">Requisitos</Heading>
                <ul>{SETUP_DETAILS.requirements.map((r) => <li key={r}>{r}</li>)}</ul>
              </Card>
            </Col>
            <Col md={6} lg={4}>
              <Card variant="panel" as="article" className="lp-details-card" data-reveal>
                <Heading level={3} size="md">Como funciona a instalação</Heading>
                <ul>{SETUP_DETAILS.install.map((r) => <li key={r}>{r}</li>)}</ul>
              </Card>
            </Col>
            <Col md={12} lg={4}>
              <Card variant="panel" as="article" className="lp-details-card" data-reveal>
                <Heading level={3} size="md">Ainda em definição</Heading>
                <ul>
                  {SETUP_DETAILS.policies.map((p) => (
                    <li key={p.title}>
                      <strong>{p.title}.</strong> {p.text}
                    </li>
                  ))}
                </ul>
              </Card>
            </Col>
          </Grid>
        </Section>
      </Band>

      <Band>
        <Section id="planos" tabIndex={-1} index={7} label="Planos">
          <Grid>
            <Col lg={7}>
              <Head title="Mensal, anual ou vitalício" intro="Compare as três modalidades. O pagamento é processado pela Stripe." />
            </Col>
            <Col>
              <PlanCards />
            </Col>
          </Grid>
        </Section>
      </Band>

      <Band alt>
        <Section id="seguranca" tabIndex={-1} index={8} label="Segurança">
          <Grid>
            <Col lg={4}>
              <Head
                title="Saiba o que o pacote já oferece."
                intro="O instalador faz backup antes de alterar arquivos, e as regras do pacote orientam os agentes a proteger segredos."
              />
            </Col>
            <Col lg={8}>
              <ul className="lp-rows" data-reveal-group>
                {TRUST.map(({ title, description, status }, index) => (
                  <li key={title} className="lp-trust-row" data-reveal>
                    <span className="lp-mono lp-row-n" aria-hidden="true">G{pad(index + 1)}</span>
                    <div className="lp-row-body">
                      <Heading level={3} size="md">{title}</Heading>
                      <p>{description}</p>
                      {status === 'planejado' && <StatusBadge status={status} />}
                    </div>
                  </li>
                ))}
              </ul>
            </Col>
          </Grid>
        </Section>
      </Band>

      <Band>
        <Section id="faq" tabIndex={-1} index={9} label="FAQ">
          <Grid>
            <Col lg={4}>
              <Head title="Perguntas frequentes" />
            </Col>
            <Col lg={8}>
              <Disclosure items={FAQ.map(({ id, question, answer }) => ({ id, title: question, content: answer }))} />
            </Col>
          </Grid>
        </Section>
      </Band>

      <Band alt>
        <Section id="cta" tabIndex={-1} index={10} label="Próximo passo">
          <Card variant="panel" className="lp-cta" data-reveal>
            <Eyebrow>Knust AI Setup</Eyebrow>
            <Heading level={2} size="xl">Uma estrutura melhor transforma sua forma de desenvolver.</Heading>
            <p>Conheça o Knust AI Setup e leve mais organização ao seu ambiente de desenvolvimento com inteligência artificial.</p>
            <div className="lp-actions">
              <Link to="/#produto" className={buttonClasses({ size: 'lg' })}>
                Quero conhecer o Setup
              </Link>
              <TextLink to="/#planos">Ver modalidades de assinatura</TextLink>
            </div>
          </Card>
        </Section>
      </Band>
    </div>
  );
}

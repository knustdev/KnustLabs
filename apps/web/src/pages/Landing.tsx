import { Link } from 'react-router-dom';
import { Accordion } from '../components/Accordion';
import { buttonClasses } from '../components/Button';
import { HoloFallback } from '../components/HoloFallback';
import { PlanCards } from '../components/PlanCards';
import { Reveal } from '../components/Reveal';
import { StatusBadge } from '../components/StatusBadge';
import { StatusHud } from '../components/StatusHud';
import { FAQ, FEATURES, HERO, PRODUCT, STEPS, TRUST } from '../content/landing';

const H2 = 'mt-4 text-3xl font-semibold tracking-[-0.03em] text-fg md:text-4xl';

/** "01 / PRODUTO" mono label + heading. */
function SectionHead({
  id,
  index,
  label,
  title,
  intro,
  center = false,
}: {
  id: string;
  index: string;
  label: string;
  title: string;
  intro?: string;
  center?: boolean;
}) {
  return (
    <div className={`max-w-2xl ${center ? 'mx-auto text-center' : ''}`}>
      <p className="k-label">
        <span aria-hidden="true">{index} / </span>
        {label}
      </p>
      <h2 id={id} className={H2}>
        {title}
      </h2>
      {intro && <p className="mt-4 text-muted">{intro}</p>}
    </div>
  );
}

/** Illustrative layout of the package; not a live product screen. */
function PackageMockup() {
  return (
    <figure className="parallax-y w-full">
      <div className="k-hud overflow-hidden rounded-[var(--k-radius-lg)] border border-hairline bg-[#0c0c10] shadow-lift">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-[#b7aeb0]/40" />
          <span className="h-2 w-2 rounded-full bg-[#b7aeb0]/40" />
          <span className="h-2 w-2 rounded-full bg-[#b7aeb0]/40" />
        </div>
        <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-6 text-[#f5f2ef]">
          <code>
            {`$ node instalar.mjs ambos\n\n`}
            <span className="text-[#b7aeb0]">{`~/.claude/agents/   `}</span>
            {`8 agentes knust-*\n`}
            <span className="text-[#b7aeb0]">{`~/.claude/skills/   `}</span>
            {`8 skills knust-*\n`}
            <span className="text-[#b7aeb0]">{`~/.setup-knust/     `}</span>
            {`regras, rubricas, roteador\n`}
            <span className="text-[#b7aeb0]">{`~/.segundo-cerebro/ `}</span>
            {`memória de longo prazo\n`}
            <span className="text-[#b7aeb0]">{`~/.codex/           `}</span>
            {`agentes, hooks, monitor`}
          </code>
        </pre>
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted">
        Estrutura do pacote. Ilustração do que o instalador organiza.
      </figcaption>
    </figure>
  );
}

export function Landing() {
  const [lead, ...rest] = HERO.title.split('. ');
  return (
    <>
      <section id="hero" tabIndex={-1} aria-labelledby="hero-title" className="k-hero">
        <div className="mx-auto grid min-h-[min(46rem,calc(100svh-4rem))] max-w-6xl items-center gap-8 px-6 pt-10 pb-20 lg:grid-cols-[1.05fr_0.95fr] lg:pt-16">
          <div>
            <p className="rise k-label">KNUST LABS</p>
            <h1
              id="hero-title"
              className="rise rise-2 mt-5 text-4xl leading-[1.04] font-semibold tracking-[-0.04em] text-fg sm:text-5xl xl:text-[3.5rem]"
            >
              {rest.length > 0 ? (
                <>
                  {lead}. <span className="text-muted">{rest.join('. ')}</span>
                </>
              ) : (
                HERO.title
              )}
            </h1>
            <p className="rise rise-2 mt-5 font-mono text-xs tracking-[0.16em] text-hud uppercase">{HERO.tagline}</p>
            <p className="rise rise-3 mt-6 max-w-xl text-lg text-muted">
              {HERO.brandNote} {HERO.subtitle}
            </p>
            <div className="rise rise-3 mt-8">
              <StatusHud />
            </div>
            <div className="rise rise-4 mt-8 flex flex-wrap gap-4">
              <Link to={{ pathname: '/', hash: 'produto' }} className={buttonClasses({ size: 'lg' })}>
                Conhecer o Knust AI Setup
              </Link>
              <Link to={{ pathname: '/', hash: 'planos' }} className={buttonClasses({ variant: 'secondary', size: 'lg' })}>
                Ver planos e assinaturas
              </Link>
            </div>
          </div>
          {/* The 3D canvas is anchored to this box (HoloStage); the poster shows until it runs. */}
          <div id="hero-visual" aria-hidden="true" className="relative order-first min-h-72 lg:order-none lg:min-h-[32rem]">
            <HoloFallback />
          </div>
        </div>
      </section>

      <section id="produto" tabIndex={-1} aria-labelledby="produto-title" className="k-divider k-scrim">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <p className="k-label">
              <span aria-hidden="true">01 / </span>Produto
            </p>
            <h2 id="produto-title" className={H2}>
              {PRODUCT.title}
            </h2>
            <div className="mt-6 space-y-4 text-muted">
              {PRODUCT.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </Reveal>
          <Reveal className="space-y-8">
            <div className="k-glass k-hud rounded-[var(--k-radius-lg)] p-8">
              <h3 className="text-xl font-semibold tracking-tight">Para quem foi desenvolvido</h3>
              <ul className="mt-5 space-y-4">
                {PRODUCT.audience.map((a) => (
                  <li key={a} className="flex gap-3 text-muted">
                    <span aria-hidden="true" className="mt-2.5 h-px w-4 shrink-0 bg-hud" />
                    {a}
                  </li>
                ))}
              </ul>
            </div>
            <div className="hidden md:block">
              <PackageMockup />
            </div>
          </Reveal>
        </div>
      </section>

      <section id="recursos" tabIndex={-1} aria-labelledby="recursos-title" className="k-divider k-scrim-soft">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <Reveal>
            <SectionHead
              id="recursos-title"
              index="02"
              label="Recursos"
              title="O que o pacote contém"
              intro="Os itens disponíveis existem no pacote atual. Os demais aparecem identificados como em desenvolvimento."
            />
          </Reveal>
          <Reveal>
            <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((f, i) => (
                <li
                  key={f.title}
                  className="k-glass flex flex-col rounded-[var(--k-radius-md)] p-6 transition-[border-color,transform] duration-[var(--k-duration-slow)] hover:-translate-y-0.5 hover:border-hud"
                >
                  <span className="font-mono text-xs text-hud">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="mt-4 text-lg font-semibold tracking-tight">{f.title}</h3>
                  <p className="mt-2 flex-1 text-sm text-muted">{f.description}</p>
                  <div className="mt-5">
                    <StatusBadge status={f.status} />
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section id="como-funciona" tabIndex={-1} aria-labelledby="como-title" className="k-divider k-scrim">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <Reveal>
            <SectionHead
              id="como-title"
              index="03"
              label="Como funciona"
              title="Da contratação à instalação"
              intro="A etapa de instalação já funciona. Contratação, conta e download dependem das próximas fases do produto."
            />
          </Reveal>
          <Reveal>
            <ol className="mt-14 grid md:grid-cols-5">
              {STEPS.map((s, i) => (
                <li key={s.title} className="k-step">
                  <span className="font-mono text-sm text-hud">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="mt-3 text-base font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm text-muted">{s.description}</p>
                  <div className="mt-4">
                    <StatusBadge status={s.status} />
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      <section id="planos" tabIndex={-1} aria-labelledby="planos-title" className="k-divider k-scrim-soft">
        <div className="mx-auto max-w-5xl px-6 py-24">
          <Reveal className="mb-14">
            <SectionHead
              id="planos-title"
              index="04"
              label="Planos"
              title="Assinatura mensal ou anual"
              intro="Duas modalidades de cobrança recorrente. Os valores serão divulgados na abertura das vendas."
              center
            />
          </Reveal>
          <Reveal>
            <PlanCards />
          </Reveal>
        </div>
      </section>

      <section id="seguranca" tabIndex={-1} aria-labelledby="seguranca-title" className="k-divider k-scrim">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <Reveal>
            <SectionHead
              id="seguranca-title"
              index="05"
              label="Segurança e confiança"
              title="O que protege você e o produto"
              intro="Descrevemos só o que existe hoje. Itens de plataforma, como licenças e distribuição controlada, estão em desenvolvimento."
            />
          </Reveal>
          <Reveal>
            <ul className="mt-14 grid gap-x-12 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {TRUST.map((t) => (
                <li key={t.title} className="k-rail py-1 pl-6">
                  <h3 className="text-lg font-semibold tracking-tight">{t.title}</h3>
                  <p className="mt-2 text-sm text-muted">{t.description}</p>
                  <div className="mt-5">
                    <StatusBadge status={t.status} />
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section id="faq" tabIndex={-1} aria-labelledby="faq-title" className="k-divider k-scrim-soft">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-[1fr_1.8fr] lg:gap-16">
          <Reveal>
            <div className="lg:sticky lg:top-28">
              <SectionHead id="faq-title" index="06" label="FAQ" title="Perguntas frequentes" />
            </div>
          </Reveal>
          <Reveal>
            <Accordion items={FAQ} />
          </Reveal>
        </div>
      </section>

      <section id="cta" tabIndex={-1} aria-labelledby="cta-title" className="k-divider k-scrim">
        <div className="mx-auto max-w-4xl px-6 py-24">
          <Reveal>
            <div className="k-glass k-hud rounded-[var(--k-radius-xl)] px-8 py-16 text-center">
              <h2 id="cta-title" className="text-3xl font-semibold tracking-[-0.03em] md:text-4xl">
                Organize seu ambiente de desenvolvimento com IA
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-muted">
                Veja as modalidades de assinatura e acompanhe a abertura das vendas.
              </p>
              <div className="mt-10">
                <Link to={{ pathname: '/', hash: 'planos' }} className={buttonClasses({ size: 'lg' })}>
                  Ver planos e assinaturas
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}

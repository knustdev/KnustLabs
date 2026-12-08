import { Link } from 'react-router-dom';
import { Accordion } from '../components/Accordion';
import { PlanCards } from '../components/PlanCards';
import { StatusBadge } from '../components/StatusBadge';
import { FAQ, FEATURES, HERO, PRODUCT, STEPS, TRUST } from '../content/landing';

function SectionHead({ id, eyebrow, title, intro }: { id: string; eyebrow: string; title: string; intro?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs tracking-[0.2em] text-accent uppercase">{eyebrow}</p>
      <h2 id={id} className="mt-3 font-serif text-3xl font-semibold tracking-tight md:text-4xl">
        {title}
      </h2>
      {intro && <p className="mt-4 text-muted">{intro}</p>}
    </div>
  );
}

const btnPrimary =
  'inline-block rounded-full bg-accent px-7 py-3 text-sm font-medium text-accent-fg shadow-soft transition-[opacity,transform] duration-[var(--k-duration)] hover:opacity-90 active:translate-y-px';
const btnSecondary =
  'inline-block rounded-full border border-line px-7 py-3 text-sm font-medium text-fg transition-colors duration-[var(--k-duration)] hover:border-accent hover:text-accent';

/** Illustrative layout of the package; not a live product screen. */
function PackageMockup() {
  return (
    <figure className="rise rise-3 w-full max-w-lg">
      <div className="overflow-hidden rounded-[var(--k-radius-lg)] border border-line bg-[#171719] shadow-lift">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#b7aeb0]/40" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#b7aeb0]/40" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#b7aeb0]/40" />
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
  return (
    <>
      <section aria-labelledby="hero-title" className="mx-auto grid max-w-6xl items-center gap-16 px-6 pt-20 pb-24 lg:grid-cols-[1.1fr_1fr] lg:pt-28">
        <div>
          <p className="rise text-xs tracking-[0.2em] text-accent uppercase">Knust Labs</p>
          <h1 id="hero-title" className="rise rise-2 mt-5 font-serif text-4xl leading-[1.1] font-semibold tracking-tight md:text-5xl lg:text-6xl">
            {HERO.title}
          </h1>
          <p className="rise rise-3 mt-6 max-w-xl text-lg text-muted">{HERO.subtitle}</p>
          <div className="rise rise-3 mt-10 flex flex-wrap gap-4">
            <Link to={{ pathname: '/', hash: 'produto' }} className={btnPrimary}>
              Conhecer o Knust AI Setup
            </Link>
            <Link to={{ pathname: '/', hash: 'planos' }} className={btnSecondary}>
              Ver planos e assinaturas
            </Link>
          </div>
        </div>
        <PackageMockup />
      </section>

      <section id="produto" tabIndex={-1} aria-labelledby="produto-title" className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-2">
          <div>
            <p className="text-xs tracking-[0.2em] text-accent uppercase">Produto</p>
            <h2 id="produto-title" className="mt-3 font-serif text-3xl font-semibold tracking-tight md:text-4xl">
              {PRODUCT.title}
            </h2>
            <div className="mt-6 space-y-4 text-muted">
              {PRODUCT.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
          <div className="rounded-[var(--k-radius-lg)] border border-line bg-surface p-8 shadow-soft">
            <h3 className="font-serif text-xl font-semibold">Para quem foi desenvolvido</h3>
            <ul className="mt-5 space-y-4">
              {PRODUCT.audience.map((a) => (
                <li key={a} className="flex gap-3 text-muted">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="recursos" tabIndex={-1} aria-labelledby="recursos-title" className="border-t border-line bg-surface/60">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <SectionHead
            id="recursos-title"
            eyebrow="Recursos"
            title="O que o pacote contém"
            intro="Os itens disponíveis existem no pacote atual. Os demais aparecem identificados como em desenvolvimento."
          />
          <ul className="mt-14 grid gap-px overflow-hidden rounded-[var(--k-radius-lg)] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <li key={f.title} className="flex flex-col bg-bg p-6 transition-colors duration-[var(--k-duration)] hover:bg-surface">
                <span className="font-mono text-xs text-silver">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-4 font-serif text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 flex-1 text-sm text-muted">{f.description}</p>
                <div className="mt-5">
                  <StatusBadge status={f.status} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="como-funciona" tabIndex={-1} aria-labelledby="como-title" className="border-t border-line">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <SectionHead
            id="como-title"
            eyebrow="Como funciona"
            title="Da contratação à instalação"
            intro="A etapa de instalação já funciona. Contratação, conta e download dependem das próximas fases do produto."
          />
          <ol className="mt-14 grid gap-8 md:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t border-line pt-5">
                <span className="font-serif text-3xl text-accent">{i + 1}</span>
                <h3 className="mt-3 text-base font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted">{s.description}</p>
                <div className="mt-4">
                  <StatusBadge status={s.status} />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="planos" tabIndex={-1} aria-labelledby="planos-title" className="border-t border-line bg-surface/60">
        <div className="mx-auto max-w-5xl px-6 py-24">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="text-xs tracking-[0.2em] text-accent uppercase">Planos</p>
            <h2 id="planos-title" className="mt-3 font-serif text-3xl font-semibold tracking-tight md:text-4xl">
              Assinatura mensal ou anual
            </h2>
            <p className="mt-4 text-muted">Duas modalidades de cobrança recorrente. Os valores serão divulgados na abertura das vendas.</p>
          </div>
          <PlanCards />
        </div>
      </section>

      <section id="seguranca" tabIndex={-1} aria-labelledby="seguranca-title" className="border-t border-line">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <SectionHead
            id="seguranca-title"
            eyebrow="Segurança e confiança"
            title="O que protege você e o produto"
            intro="Descrevemos só o que existe hoje. Itens de plataforma, como licenças e distribuição controlada, estão em desenvolvimento."
          />
          <ul className="mt-14 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {TRUST.map((t) => (
              <li key={t.title} className="rounded-[var(--k-radius-lg)] border border-line bg-surface p-6 shadow-soft">
                <h3 className="font-serif text-lg font-semibold">{t.title}</h3>
                <p className="mt-2 text-sm text-muted">{t.description}</p>
                <div className="mt-5">
                  <StatusBadge status={t.status} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="faq" tabIndex={-1} aria-labelledby="faq-title" className="border-t border-line bg-surface/60">
        <div className="mx-auto max-w-3xl px-6 py-24">
          <div className="mb-12">
            <p className="text-xs tracking-[0.2em] text-accent uppercase">FAQ</p>
            <h2 id="faq-title" className="mt-3 font-serif text-3xl font-semibold tracking-tight md:text-4xl">
              Perguntas frequentes
            </h2>
          </div>
          <Accordion items={FAQ} />
        </div>
      </section>

      <section aria-labelledby="cta-title" className="border-t border-line">
        <div className="mx-auto max-w-3xl px-6 py-24 text-center">
          <h2 id="cta-title" className="font-serif text-3xl font-semibold tracking-tight md:text-4xl">
            Organize seu ambiente de desenvolvimento com IA
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted">
            Veja as modalidades de assinatura e acompanhe a abertura das vendas.
          </p>
          <div className="mt-10">
            <Link to={{ pathname: '/', hash: 'planos' }} className={btnPrimary}>
              Ver planos e assinaturas
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

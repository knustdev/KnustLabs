import { useRef, useState, type KeyboardEvent } from 'react';
import { PLANS, formatPrice, planCheckoutState, type BillingInterval, type Plan } from '@knust/shared';

const OPTIONS: { interval: BillingInterval; label: string }[] = [
  { interval: 'month', label: 'Mensal' },
  { interval: 'year', label: 'Anual' },
];

function PlanCard({ plan, selected }: { plan: Plan; selected: boolean }) {
  const ready = planCheckoutState(plan) === 'ready';
  return (
    <article
      aria-label={`Plano ${plan.name}`}
      className={`relative flex flex-col rounded-[var(--k-radius-lg)] border bg-surface p-8 transition-[border-color,box-shadow,transform] duration-[var(--k-duration)] ${
        selected ? 'border-accent shadow-lift md:-translate-y-1' : 'border-line shadow-soft'
      }`}
    >
      <h3 className="font-serif text-2xl font-semibold">{plan.name}</h3>
      <p className="mt-6 text-3xl font-semibold tracking-tight">{formatPrice(plan.priceCents, plan.currency)}</p>
      {plan.priceCents !== null && <p className="mt-1 text-sm text-muted">{plan.interval === 'month' ? 'por mês' : 'por ano'}</p>}
      <ul className="mt-8 space-y-3 text-sm">
        {plan.benefits.map((b) => (
          <li key={b} className="flex gap-3">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 shrink-0 text-accent" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
            {b}
          </li>
        ))}
      </ul>
      {plan.terms.length > 0 && (
        <ul className="mt-6 space-y-1 text-xs text-muted">
          {plan.terms.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      <div className="mt-10">
        {/* ponytail: real checkout (Stripe, Phase 05) replaces this button when state is 'ready'. */}
        <button
          type="button"
          disabled={!ready}
          aria-describedby={ready ? undefined : 'planos-aviso'}
          className="w-full rounded-full bg-accent px-5 py-3 text-sm font-medium text-accent-fg transition-opacity duration-[var(--k-duration)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {ready ? 'Contratar' : 'Contratação em breve'}
        </button>
      </div>
    </article>
  );
}

export function PlanCards() {
  const [billing, setBilling] = useState<BillingInterval>('year');
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const n = (i + step + OPTIONS.length) % OPTIONS.length;
    setBilling(OPTIONS[n]!.interval);
    refs.current[n]?.focus();
  };
  return (
    <div>
      <div role="radiogroup" aria-label="Modalidade de cobrança" className="mx-auto flex w-fit rounded-full border border-line bg-surface p-1">
        {OPTIONS.map((o, i) => (
          <button
            key={o.interval}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={billing === o.interval}
            tabIndex={billing === o.interval ? 0 : -1}
            onKeyDown={(e) => onKeyDown(e, i)}
            onClick={() => setBilling(o.interval)}
            className={`rounded-full px-6 py-2 text-sm font-medium transition-colors duration-[var(--k-duration)] ${
              billing === o.interval ? 'bg-accent text-accent-fg' : 'text-muted hover:text-fg'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div className="mt-12 grid gap-8 md:grid-cols-2">
        {PLANS.map((p) => (
          <PlanCard key={p.id} plan={p} selected={p.interval === billing} />
        ))}
      </div>
      <p id="planos-aviso" className="mx-auto mt-8 max-w-2xl text-center text-sm text-muted">
        A contratação ainda não está disponível. Valores, condições, política de cancelamento e de dispositivos serão
        publicados antes da abertura das vendas.
      </p>
    </div>
  );
}

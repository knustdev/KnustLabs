import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { PLANS, type BillingInterval, type Plan } from '@knust/shared';
import { buildPlanDetails } from '../lib/planDetails';
import { Button } from './Button';
import { Modal } from './Modal';

const OPTIONS: { interval: BillingInterval; label: string }[] = [
  { interval: 'month', label: 'Mensal' },
  { interval: 'year', label: 'Anual' },
];

function Check() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 shrink-0 text-hud" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function PlanCard({ plan, selected }: { plan: Plan; selected: boolean }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const noticeId = useId();
  const d = buildPlanDetails(plan);
  return (
    <article
      aria-label={`Plano ${plan.name}`}
      className={`k-glass k-hud relative flex flex-col rounded-[var(--k-radius-lg)] p-8 transition-[border-color,box-shadow,transform] duration-[var(--k-duration-slow)] ${
        selected ? 'border-hud shadow-lift md:-translate-y-1' : 'opacity-90'
      }`}
    >
      <h3 className="text-2xl font-semibold tracking-tight">{plan.name}</h3>
      <p className="mt-6 text-3xl font-semibold tracking-tight">{d.priceLabel}</p>
      {d.intervalLabel && <p className="mt-1 text-sm text-muted">{d.intervalLabel}</p>}
      <ul className="mt-8 space-y-3 text-sm">
        {d.benefits.map((b) => (
          <li key={b} className="flex gap-3">
            <Check />
            {b}
          </li>
        ))}
      </ul>
      {d.terms.length > 0 && (
        <ul className="mt-6 space-y-1 text-xs text-muted">
          {d.terms.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      <div className="mt-10 flex flex-col gap-3">
        {/* ponytail: real checkout (Stripe, Phase 05) replaces this button when state is 'ready'. */}
        <Button size="lg" fullWidth disabled={!d.ready} aria-describedby={d.ready ? undefined : 'planos-aviso'}>
          {d.checkoutLabel}
        </Button>
        <Button variant="secondary" size="lg" fullWidth aria-haspopup="dialog" onClick={() => setDetailsOpen(true)}>
          Detalhes do plano
        </Button>
      </div>
      <Modal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title={d.title}
        description={d.description}
        footer={
          <Button size="lg" fullWidth disabled={!d.ready} aria-describedby={d.ready ? undefined : noticeId}>
            {d.checkoutLabel}
          </Button>
        }
      >
        <p className="k-label">{d.availabilityLabel}</p>
        <p className="mt-4 text-2xl font-semibold tracking-tight">
          {d.priceLabel}
          {d.intervalLabel && <span className="ml-2 text-sm font-normal text-muted">{d.intervalLabel}</span>}
        </p>
        <ul className="mt-6 space-y-3 text-sm">
          {d.benefits.map((b) => (
            <li key={b} className="flex gap-3">
              <Check />
              {b}
            </li>
          ))}
        </ul>
        {d.terms.length > 0 && (
          <ul className="mt-6 space-y-1 text-xs text-muted">
            {d.terms.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
        {!d.ready && (
          <p id={noticeId} className="mt-6 text-sm text-muted">
            A contratação ainda não está disponível. Valores, condições, política de cancelamento e de dispositivos serão
            publicados antes da abertura das vendas.
          </p>
        )}
      </Modal>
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
      <div role="radiogroup" aria-label="Modalidade de cobrança" className="k-glass mx-auto flex w-fit rounded-full p-1">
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
            className={`rounded-full px-6 py-2 text-sm font-medium transition-colors duration-[var(--k-duration)] active:scale-[0.98] ${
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

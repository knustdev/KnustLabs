import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { PLANS, type BillingInterval, type Plan } from '@knust/shared';
import { buildPlanDetails } from '../lib/planDetails';
import { AppLink } from './AppLink';
import { Button, buttonClasses } from './Button';
import { Modal } from './Modal';
import { Notice } from './Notice';

const OPTIONS: { interval: BillingInterval; label: string }[] = [
  { interval: 'month', label: 'Mensal' },
  { interval: 'year', label: 'Anual' },
  { interval: 'once', label: 'Vitalício' },
];

function Check() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" className="lp-plan-check" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function Promo({ d }: { d: ReturnType<typeof buildPlanDetails> }) {
  if (!d.compareAtLabel) return null;
  return (
    <div className="lp-plan-promo">
      <p>
        <s>{d.compareAtLabel}</s> <strong>Economize {d.savingsLabel}</strong>
      </p>
      <p>Um único pagamento de {d.priceLabel} no lugar de 12 mensalidades. Equivale a {d.monthlyEquivalentLabel} por mês.</p>
    </div>
  );
}

function PlanCard({ plan, selected }: { plan: Plan; selected: boolean }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const noticeId = useId();
  const d = buildPlanDetails(plan);
  const to = `/checkout?plano=${plan.id}`;
  const cta = d.ready ? (
    <AppLink to={to} className={buttonClasses({ size: 'lg', fullWidth: true })}>
      {d.checkoutLabel}
    </AppLink>
  ) : (
    <Button size="lg" fullWidth disabled aria-describedby={noticeId}>
      {d.checkoutLabel}
    </Button>
  );
  return (
    <article aria-label={`Plano ${plan.name}`} className="lp-plan" data-selected={selected}>
      <p className="lp-plan-pick lp-mono" aria-hidden={!selected}>{selected ? 'Modalidade escolhida' : ' '}</p>
      <div className="lp-plan-heading">
        <h3>{plan.name}</h3>
        {d.badge ? <span className="lp-plan-badge">Promoção</span> : <span>{d.availabilityLabel}</span>}
      </div>
      {d.compareAtLabel && <s className="lp-plan-was">{d.compareAtLabel}</s>}
      <p className="lp-plan-price">{d.priceLabel}</p>
      {d.intervalLabel && <p className="mt-1 text-sm text-muted">{d.intervalLabel}</p>}
      <Promo d={d} />
      <ul className="lp-plan-benefits">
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
      <div className="lp-plan-actions">
        {cta}
        <Button variant="secondary" size="lg" fullWidth aria-haspopup="dialog" onClick={() => setDetailsOpen(true)}>
          Detalhes do plano
        </Button>
      </div>
      <Modal open={detailsOpen} onClose={() => setDetailsOpen(false)} title={d.title} description={d.description} footer={cta}>
        <p className="k-label">{d.availabilityLabel}</p>
        <p className="mt-4 text-2xl font-semibold tracking-tight">
          {d.priceLabel}
          {d.intervalLabel && <span className="ml-2 text-sm font-normal text-muted">{d.intervalLabel}</span>}
        </p>
        <Promo d={d} />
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
            A contratação ainda não está disponível para este plano.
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
      <div role="radiogroup" aria-label="Modalidade de cobrança" className="lp-billing">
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
            className="lp-billing-option"
          >
            {o.label}
          </button>
        ))}
      </div>
      <div className="lp-plan-grid">
        {PLANS.map((p) => (
          <PlanCard key={p.id} plan={p} selected={p.interval === billing} />
        ))}
      </div>
      <Notice className="lp-plan-note">
        Pagamento processado pela Stripe. Valores em reais. Condições, política de cancelamento e de
        dispositivos serão publicadas antes da abertura das vendas.
      </Notice>
    </div>
  );
}

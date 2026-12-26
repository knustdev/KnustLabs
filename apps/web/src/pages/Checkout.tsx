import { useId, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PLANS, formatPrice, monthlyEquivalentCents, planCheckoutState, savingsCents, type Plan } from '@knust/shared';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Notice } from '../components/Notice';
import { Eyebrow, Heading, TextLink } from '../components/Typography';
import { SETUP_DETAILS } from '../content/landing';
import { createCheckoutSession } from '../lib/checkout';
import { buildPlanDetails } from '../lib/planDetails';
import './checkout.css';

const DEFAULT_PLAN = 'anual';

/** First-year cost in minor units, from plan data only. */
function firstYearCents(p: Plan): number | null {
  if (p.priceCents === null) return null;
  return p.interval === 'month' ? p.priceCents * 12 : p.priceCents;
}

/** Truthful comparisons derived from PLANS. No invented scarcity, deadline or social proof. */
function insightsFor(plan: Plan): string[] {
  const out: string[] = [];
  const monthly = PLANS.find((p) => p.interval === 'month');
  const yearly = PLANS.find((p) => p.interval === 'year');
  if (plan.interval === 'once') {
    if (plan.priceCents !== null && monthly?.priceCents) out.push(`Um pagamento só, equivalente a menos de ${Math.ceil(plan.priceCents / monthly.priceCents)} meses do plano Mensal.`);
    if (plan.priceCents !== null && yearly?.priceCents && yearly.priceCents > plan.priceCents) out.push(`${formatPrice(yearly.priceCents - plan.priceCents, plan.currency)} a menos que o plano Anual no primeiro ano.`);
    out.push('Sem renovação automática: você paga uma vez.');
  } else if (plan.interval === 'year') {
    const m = monthlyEquivalentCents(plan);
    if (m !== null) out.push(`Equivale a ${formatPrice(m, plan.currency)} por mês, em uma cobrança por ano.`);
    out.push('Uma cobrança por ano, sem surpresa mensal.');
  } else {
    out.push('Cobrança mensal, sem compromisso de um ano inteiro pago adiantado.');
  }
  return out;
}

const cheapestYear = (() => {
  const costs = PLANS.map((p) => ({ id: p.id, c: firstYearCents(p) })).filter((x): x is { id: string; c: number } => x.c !== null);
  return costs.reduce((a, b) => (b.c < a.c ? b : a)).id;
})();

function Check() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" className="co-check" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function PlanChoice({ plan, selected, onSelect }: { plan: Plan; selected: boolean; onSelect: () => void }) {
  const d = buildPlanDetails(plan);
  const save = savingsCents(plan);
  return (
    <label className="co-choice" data-selected={selected}>
      <input type="radio" name="plano" value={plan.id} checked={selected} onChange={onSelect} className="co-sr" />
      <span className="co-radio" aria-hidden="true" />
      <span className="co-choice-body">
        <span className="co-choice-top">
          <strong>{plan.name}</strong>
          {plan.badge && <Badge tone="signal">Promoção</Badge>}
          {plan.id === cheapestYear && <Badge tone="signal">Menor custo no primeiro ano</Badge>}
        </span>
        <span className="co-choice-sub">{d.description}</span>
        {save > 0 && (
          <span className="co-choice-save">Economize {formatPrice(save, plan.currency)} no ano</span>
        )}
      </span>
      <span className="co-choice-price">
        {plan.compareAtCents !== undefined && (
          <s className="co-was">{formatPrice(plan.compareAtCents, plan.currency)}</s>
        )}
        <b>{d.priceLabel}</b>
        {d.intervalLabel && <small>{d.intervalLabel}</small>}
      </span>
    </label>
  );
}

function Summary({ plan }: { plan: Plan }) {
  const d = buildPlanDetails(plan);
  const save = savingsCents(plan);
  const perMonth = monthlyEquivalentCents(plan);
  const monthly = PLANS.find((p) => p.interval === 'month');
  return (
    <>
      <dl className="co-lines">
        <div>
          <dt>Plano {plan.name}</dt>
          <dd>{plan.compareAtCents !== undefined ? formatPrice(plan.compareAtCents, plan.currency) : d.priceLabel}</dd>
        </div>
        {save > 0 && (
          <div className="co-promo-line">
            <dt>
              Promoção anual
              {monthly?.priceCents != null && (
                <small>12 meses de {formatPrice(monthly.priceCents, plan.currency)} por um pagamento só</small>
              )}
            </dt>
            <dd>− {formatPrice(save, plan.currency)}</dd>
          </div>
        )}
        <div className="co-total">
          <dt>Total hoje</dt>
          <dd>
            {d.priceLabel}
            {d.intervalLabel && <small>{d.intervalLabel}</small>}
          </dd>
        </div>
      </dl>
      {perMonth !== null && <p className="co-note">Equivale a {formatPrice(perMonth, plan.currency)} por mês.</p>}
    </>
  );
}

/** Review and pay page. The client sends only the plan id; the API owns price and URLs. */
export function Checkout() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('plano');
  const plan = PLANS.find((p) => p.id === requested) ?? PLANS.find((p) => p.id === DEFAULT_PLAN)!;
  const d = buildPlanDetails(plan);
  const [accepted, setAccepted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const ready = planCheckoutState(plan) === 'ready';
  const insights = insightsFor(plan);

  const pay = async () => {
    if (pending || !accepted || !ready) return;
    setPending(true);
    setError(null);
    const r = await createCheckoutSession(plan.id);
    if (r.ok) {
      window.location.assign(r.url);
      return;
    }
    setError(r.message);
    setPending(false);
  };

  const choose = (id: string) => {
    setError(null);
    setParams({ plano: id }, { replace: true });
  };

  return (
    <div className="co-split checkout-page">
      <aside className="co-aside" aria-label="Resumo do pedido">
        <div className="co-aside-in">
          <TextLink to="/setup#planos" className="co-back">
            ← Voltar aos planos
          </TextLink>
          <Eyebrow>Contratação · Knust AI Setup</Eyebrow>
          <p className="co-plan-name">Plano {plan.name}</p>
          <p key={plan.id} className="co-big-price">
            {d.priceLabel}
            {d.intervalLabel && <small>{d.intervalLabel}</small>}
          </p>
          <Summary plan={plan} />
          <h2 className="co-h">O que está incluído</h2>
          <ul className="co-list">
            {d.benefits.map((b) => (
              <li key={b}>
                <Check />
                {b}
              </li>
            ))}
          </ul>
          {d.terms.length > 0 && (
            <ul className="co-terms">
              {d.terms.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      <section className="co-flow" aria-labelledby="checkout-title">
        <div className="co-flow-in">
          <ol className="co-steps" aria-label="Etapas">
            <li data-state="done">Plano</li>
            <li data-state="current" aria-current="step">
              Revisão
            </li>
            <li>Pagamento seguro</li>
          </ol>
          <Heading level={1} size="xl" id="checkout-title">
            Finalize a sua assinatura
          </Heading>

          <fieldset className="co-block">
            <legend className="co-h">1. Escolha o plano</legend>
            <div className="co-choices">
              {PLANS.map((p) => (
                <PlanChoice key={p.id} plan={p} selected={p.id === plan.id} onSelect={() => choose(p.id)} />
              ))}
            </div>
          </fieldset>

          <aside key={plan.id} className="co-why" aria-label={`Por que o plano ${plan.name}`}>
            <p className="co-why-title">Por que o plano {plan.name}</p>
            <ul>
              {insights.map((i) => (
                <li key={i}>
                  <Check />
                  {i}
                </li>
              ))}
            </ul>
          </aside>

          <ul className="co-trust" aria-label="Garantias de segurança">
            <li>Pagamento pela Stripe</li>
            <li>Cartão não passa pela Knust</li>
            <li>Acesso após confirmação</li>
          </ul>

          <section className="co-block" aria-labelledby="co-pay">
            <h2 id="co-pay" className="co-h">
              2. Pagamento
            </h2>
            <p className="co-text">
              Você será levado à página de pagamento da Stripe para informar os dados. Os meios disponíveis aparecem
              lá. Alguns, como Pix, podem levar alguns minutos para confirmar.
            </p>
            <ul className="co-list">
              <li>
                <Check />
                Pagamento processado pela Stripe, em reais.
              </li>
              <li>
                <Check />
                Os dados do cartão não passam pelos servidores da Knust Labs.
              </li>
              <li>
                <Check />
                O acesso é liberado somente depois da confirmação do pagamento.
              </li>
            </ul>
          </section>

          <details className="co-more">
            <summary>Sobre o Setup: requisitos, instalação e o que ainda está em definição</summary>
            <div className="co-cols">
              <div>
                <h3 className="co-h3">Requisitos</h3>
                <ul className="co-list">
                  {SETUP_DETAILS.requirements.map((r) => (
                    <li key={r}>
                      <Check />
                      {r}
                    </li>
                  ))}
                </ul>
                <h3 className="co-h3">O que cada plano libera</h3>
                <p className="co-text">{SETUP_DETAILS.planUnlocks}</p>
              </div>
              <div>
                <h3 className="co-h3">Como funciona a instalação</h3>
                <ul className="co-list">
                  {SETUP_DETAILS.install.map((r) => (
                    <li key={r}>
                      <Check />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <h3 className="co-h3">Ainda em definição</h3>
            <ul className="co-policies">
              {SETUP_DETAILS.policies.map((p) => (
                <li key={p.title}>
                  <Badge>Planejado</Badge>
                  <span>
                    <strong>{p.title}.</strong> {p.text}
                  </span>
                </li>
              ))}
            </ul>
          </details>

          <div className="co-pay-bar">
            <label className="co-accept">
              <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
              <span>
                Li e aceito os{' '}
                <TextLink to="/termos" target="_blank" rel="noopener">
                  Termos de uso
                </TextLink>{' '}
                e a{' '}
                <TextLink to="/privacidade" target="_blank" rel="noopener">
                  Política de privacidade
                </TextLink>
                .
              </span>
            </label>
            <Button
              size="lg"
              fullWidth
              disabled={!accepted || !ready}
              loading={pending}
              onClick={pay}
              aria-describedby={error ? errorId : undefined}
            >
              {ready ? `${plan.interval === 'once' ? 'Comprar' : 'Assinar'} ${plan.name} · ${d.priceLabel}` : 'Indisponível no momento'}
            </Button>
            {!accepted && <p className="co-hint">Aceite os termos para continuar.</p>}
            {error && (
              <Notice tone="error" id={errorId} className="mt-4">
                {error}
              </Notice>
            )}
            <p className="co-hint">Pagamento seguro processado pela Stripe.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

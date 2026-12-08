import { useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PLANS, formatPrice, monthlyEquivalentCents, planCheckoutState, savingsCents, type Plan } from '@knust/shared';
import { Button } from '../components/Button';
import { SETUP_DETAILS } from '../content/landing';
import { createCheckoutSession } from '../lib/checkout';
import { buildPlanDetails } from '../lib/planDetails';
import './checkout.css';

const DEFAULT_PLAN = 'anual';

function Check() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" className="kc-check" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function PlanChoice({ plan, selected, onSelect }: { plan: Plan; selected: boolean; onSelect: () => void }) {
  const d = buildPlanDetails(plan);
  const save = savingsCents(plan);
  return (
    <label className="kc-choice" data-selected={selected}>
      <input type="radio" name="plano" value={plan.id} checked={selected} onChange={onSelect} className="kc-sr" />
      <span className="kc-radio" aria-hidden="true" />
      <span className="kc-choice-body">
        <span className="kc-choice-top">
          <strong>{plan.name}</strong>
          {plan.badge && <span className="kc-badge">Promoção</span>}
        </span>
        <span className="kc-choice-sub">{d.description}</span>
        {save > 0 && (
          <span className="kc-choice-save">Economize {formatPrice(save, plan.currency)} no ano</span>
        )}
      </span>
      <span className="kc-choice-price">
        {plan.compareAtCents !== undefined && (
          <s className="kc-was">{formatPrice(plan.compareAtCents, plan.currency)}</s>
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
    <dl className="kc-lines">
      <div>
        <dt>Plano {plan.name}</dt>
        <dd>{plan.compareAtCents !== undefined ? formatPrice(plan.compareAtCents, plan.currency) : d.priceLabel}</dd>
      </div>
      {save > 0 && (
        <div className="kc-promo-line">
          <dt>
            Promoção anual
            {monthly?.priceCents != null && (
              <small>12 meses de {formatPrice(monthly.priceCents, plan.currency)} por um pagamento só</small>
            )}
          </dt>
          <dd>− {formatPrice(save, plan.currency)}</dd>
        </div>
      )}
      <div className="kc-total">
        <dt>Total hoje</dt>
        <dd>
          {d.priceLabel}
          {d.intervalLabel && <small>{d.intervalLabel}</small>}
        </dd>
      </div>
      {perMonth !== null && <p className="kc-note">Equivale a {formatPrice(perMonth, plan.currency)} por mês.</p>}
    </dl>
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

  return (
    <section className="kc" aria-labelledby="checkout-title">
      <div className="kc-wrap">
        <Link to={{ pathname: '/', hash: 'planos' }} className="kc-back">
          ← Voltar aos planos
        </Link>
        <p className="kc-kicker">Contratação · Knust AI Setup</p>
        <h1 id="checkout-title" className="kc-title">
          Finalize a sua assinatura
        </h1>
        <ol className="kc-steps" aria-label="Etapas">
          <li data-state="done">Plano</li>
          <li data-state="current" aria-current="step">
            Revisão
          </li>
          <li>Pagamento seguro</li>
        </ol>

        <div className="kc-grid">
          <div className="kc-main">
            <fieldset className="kc-card">
              <legend className="kc-h">1. Escolha o plano</legend>
              <div className="kc-choices">
                {PLANS.map((p) => (
                  <PlanChoice
                    key={p.id}
                    plan={p}
                    selected={p.id === plan.id}
                    onSelect={() => {
                      setError(null);
                      setParams({ plano: p.id }, { replace: true });
                    }}
                  />
                ))}
              </div>
            </fieldset>

            <section className="kc-card" aria-labelledby="kc-incl">
              <h2 id="kc-incl" className="kc-h">
                2. O que está incluído
              </h2>
              <ul className="kc-list">
                {d.benefits.map((b) => (
                  <li key={b}>
                    <Check />
                    {b}
                  </li>
                ))}
              </ul>
              {d.terms.length > 0 && (
                <ul className="kc-terms">
                  {d.terms.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}
            </section>

            <section className="kc-card" aria-labelledby="kc-setup">
              <h2 id="kc-setup" className="kc-h">
                Sobre o Setup
              </h2>
              <div className="kc-cols">
                <div>
                  <h3 className="kc-h3">Requisitos</h3>
                  <ul className="kc-list">
                    {SETUP_DETAILS.requirements.map((r) => (
                      <li key={r}>
                        <Check />
                        {r}
                      </li>
                    ))}
                  </ul>
                  <h3 className="kc-h3">O que cada plano libera</h3>
                  <p className="kc-text">{SETUP_DETAILS.planUnlocks}</p>
                </div>
                <div>
                  <h3 className="kc-h3">Como funciona a instalação</h3>
                  <ul className="kc-list">
                    {SETUP_DETAILS.install.map((r) => (
                      <li key={r}>
                        <Check />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <h3 className="kc-h3">Ainda em definição</h3>
              <ul className="kc-policies">
                {SETUP_DETAILS.policies.map((p) => (
                  <li key={p.title}>
                    <span className="kc-badge kc-badge-soft">Planejado</span>
                    <span>
                      <strong>{p.title}.</strong> {p.text}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="kc-card" aria-labelledby="kc-pay">
              <h2 id="kc-pay" className="kc-h">
                3. Pagamento
              </h2>
              <p className="kc-text">
                Você será levado à página de pagamento da Stripe para informar os dados. Os meios disponíveis aparecem
                lá. Alguns, como Pix, podem levar alguns minutos para confirmar.
              </p>
              <ul className="kc-trust">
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
          </div>

          <aside className="kc-aside" aria-label="Resumo do pedido">
            <div className="kc-card kc-sticky">
              <h2 className="kc-h">Resumo do pedido</h2>
              <Summary plan={plan} />
              <label className="kc-accept">
                <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                <span>
                  Li e aceito os{' '}
                  <Link to="/termos" target="_blank" rel="noopener">
                    Termos de uso
                  </Link>{' '}
                  e a{' '}
                  <Link to="/privacidade" target="_blank" rel="noopener">
                    Política de privacidade
                  </Link>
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
                Ir para o pagamento seguro
              </Button>
              {!accepted && <p className="kc-hint">Aceite os termos para continuar.</p>}
              {error && (
                <p id={errorId} role="alert" className="kc-error">
                  {error}
                </p>
              )}
              <p className="kc-lock">Ambiente de teste da Stripe. Nenhuma cobrança real é feita.</p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

import { formatPrice, monthlyEquivalentCents, planCheckoutState, savingsCents, type BillingInterval, type Plan } from '@knust/shared';

export interface PlanDetails {
  title: string;
  description: string;
  priceLabel: string;
  /** null while the price is undefined: never imply a billing period without a price. */
  intervalLabel: string | null;
  benefits: readonly string[];
  terms: readonly string[];
  ready: boolean;
  /** Same text the plan card uses for its checkout button. */
  checkoutLabel: string;
  availabilityLabel: string;
  /** Reference price ("de") when the plan is on promotion. */
  compareAtLabel: string | null;
  savingsLabel: string | null;
  monthlyEquivalentLabel: string | null;
  badge: string | null;
}

const DESCRIPTION: Record<BillingInterval, string> = {
  month: 'Assinatura com cobrança recorrente mensal.',
  year: 'Assinatura com cobrança recorrente anual.',
  once: 'Pagamento único, sem cobrança recorrente.',
};
const INTERVAL_LABEL: Record<BillingInterval, string> = { month: 'por mês', year: 'por ano', once: 'pagamento único' };

/** Derives the details modal content from plan data only; invents nothing. */
export function buildPlanDetails(plan: Plan): PlanDetails {
  const ready = planCheckoutState(plan) === 'ready';
  const monthly = monthlyEquivalentCents(plan);
  return {
    title: `Plano ${plan.name}`,
    description: DESCRIPTION[plan.interval],
    priceLabel: formatPrice(plan.priceCents, plan.currency),
    intervalLabel: plan.priceCents !== null ? INTERVAL_LABEL[plan.interval] : null,
    benefits: plan.benefits,
    terms: plan.terms,
    ready,
    checkoutLabel: ready ? 'Contratar' : 'Contratação em breve',
    availabilityLabel: ready ? 'Contratação disponível' : 'Contratação ainda não disponível',
    compareAtLabel: plan.compareAtCents !== undefined ? formatPrice(plan.compareAtCents, plan.currency) : null,
    savingsLabel: savingsCents(plan) > 0 ? formatPrice(savingsCents(plan), plan.currency) : null,
    monthlyEquivalentLabel: monthly !== null ? formatPrice(monthly, plan.currency) : null,
    badge: plan.badge ?? null,
  };
}

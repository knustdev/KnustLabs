import { formatPrice, planCheckoutState, type Plan } from '@knust/shared';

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
}

/** Derives the details modal content from plan data only; invents nothing. */
export function buildPlanDetails(plan: Plan): PlanDetails {
  const ready = planCheckoutState(plan) === 'ready';
  const period = plan.interval === 'month' ? 'mensal' : 'anual';
  return {
    title: `Plano ${plan.name}`,
    description: `Assinatura com cobrança recorrente ${period}.`,
    priceLabel: formatPrice(plan.priceCents, plan.currency),
    intervalLabel: plan.priceCents !== null ? (plan.interval === 'month' ? 'por mês' : 'por ano') : null,
    benefits: plan.benefits,
    terms: plan.terms,
    ready,
    checkoutLabel: ready ? 'Contratar' : 'Contratação em breve',
    availabilityLabel: ready ? 'Contratação disponível' : 'Contratação ainda não disponível',
  };
}

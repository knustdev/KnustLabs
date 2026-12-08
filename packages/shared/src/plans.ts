export type BillingInterval = 'month' | 'year';

export interface Plan {
  readonly id: string;
  readonly interval: BillingInterval;
  readonly name: string;
  /** Minor units. null = commercial decision pending; never invent a value. */
  readonly priceCents: number | null;
  readonly currency: string;
  /** Stripe Price id. null until Phase 05 wires Stripe. */
  readonly stripePriceId: string | null;
  readonly benefits: readonly string[];
  /** Subscription conditions. Empty until the owner defines them. */
  readonly terms: readonly string[];
}

/**
 * Single source of plan data for the landing.
 * ponytail: static until the API serves plans (Phase 03/05); then replace this
 * constant by a fetch and keep Plan as the contract.
 */
export const PLANS: readonly Plan[] = [
  {
    id: 'mensal',
    interval: 'month',
    name: 'Mensal',
    priceCents: null,
    currency: 'BRL',
    stripePriceId: null,
    benefits: ['Acesso ao Knust AI Setup'],
    terms: [],
  },
  {
    id: 'anual',
    interval: 'year',
    name: 'Anual',
    priceCents: null,
    currency: 'BRL',
    stripePriceId: null,
    benefits: ['Acesso ao Knust AI Setup'],
    terms: [],
  },
];

export type CheckoutState = 'unavailable' | 'ready';

/** Checkout is offered only when price and Stripe Price id both exist. */
export function planCheckoutState(plan: Plan): CheckoutState {
  return plan.priceCents !== null && plan.priceCents > 0 && plan.stripePriceId !== null ? 'ready' : 'unavailable';
}

export function formatPrice(priceCents: number | null, currency: string): string {
  if (priceCents === null) return 'A definir';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(priceCents / 100);
}

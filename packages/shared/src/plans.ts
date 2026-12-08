/** 'once' = pagamento único (vitalício). */
export type BillingInterval = 'month' | 'year' | 'once';

export interface Plan {
  readonly id: string;
  readonly interval: BillingInterval;
  readonly name: string;
  /** Minor units. null = commercial decision pending; never invent a value. */
  readonly priceCents: number | null;
  /** Reference price without the promotion (minor units), for the "de/por" display. */
  readonly compareAtCents?: number;
  /** Short promotional tag shown on the card. */
  readonly badge?: string;
  readonly currency: string;
  readonly benefits: readonly string[];
  /** Subscription conditions. Empty until the owner defines them. */
  readonly terms: readonly string[];
}

/**
 * Single source of plan data for the landing (test-mode prices; ids match the checkout API).
 * ponytail: static until the API serves plans (Phase 03/05); then replace this
 * constant by a fetch and keep Plan as the contract.
 */
export const PLANS: readonly Plan[] = [
  {
    id: 'mensal',
    interval: 'month',
    name: 'Mensal',
    priceCents: 6990,
    currency: 'BRL',
    benefits: ['Acesso ao Knust AI Setup','8 agentes por papel e 8 skills especializadas','Regras, rubricas e roteador de modelos','Segundo cérebro e monitor de limites','Instalador para Claude Code e Codex'],
    terms: ['Cobrança recorrente mensal, renovada automaticamente.'],
  },
  {
    id: 'anual',
    interval: 'year',
    name: 'Anual',
    priceCents: 70000,
    compareAtCents: 6990 * 12,
    badge: 'Promoção: pague R$ 700 no ano',
    currency: 'BRL',
    benefits: ['Acesso ao Knust AI Setup','8 agentes por papel e 8 skills especializadas','Regras, rubricas e roteador de modelos','Segundo cérebro e monitor de limites','Instalador para Claude Code e Codex'],
    terms: ['Cobrança recorrente anual, renovada automaticamente.'],
  },
  {
    id: 'vitalicio',
    interval: 'once',
    name: 'Vitalício',
    priceCents: 17000,
    currency: 'BRL',
    benefits: ['Acesso ao Knust AI Setup','8 agentes por papel e 8 skills especializadas','Regras, rubricas e roteador de modelos','Segundo cérebro e monitor de limites','Instalador para Claude Code e Codex'],
    terms: ['Pagamento único, sem renovação.'],
  },
];

export type CheckoutState = 'unavailable' | 'ready';

/** Checkout is offered when the price exists. Stripe Price ids live only on the server. */
export function planCheckoutState(plan: Plan): CheckoutState {
  return plan.priceCents !== null && plan.priceCents > 0 ? 'ready' : 'unavailable';
}

export function formatPrice(priceCents: number | null, currency: string): string {
  if (priceCents === null) return 'A definir';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(priceCents / 100);
}

/** Savings versus the reference price, in minor units. 0 when there is no promotion. */
export function savingsCents(plan: Plan): number {
  if (plan.priceCents === null || plan.compareAtCents === undefined) return 0;
  return Math.max(plan.compareAtCents - plan.priceCents, 0);
}

/** Monthly cost of a yearly plan (rounded to cents); null for other intervals or no price. */
export function monthlyEquivalentCents(plan: Plan): number | null {
  if (plan.interval !== 'year' || plan.priceCents === null) return null;
  return Math.round(plan.priceCents / 12);
}

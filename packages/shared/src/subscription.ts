/** Internal commercial states. Source of truth for entitlements. */
export const SUBSCRIPTION_STATES = [
  'pending',
  'trialing',
  'active',
  'past_due',
  'canceled',
  'unpaid',
  'incomplete',
] as const;
export type SubscriptionState = (typeof SUBSCRIPTION_STATES)[number];

/** Stripe subscription.status -> internal state. Unknown values fail closed. */
export function mapStripeStatus(status: string): SubscriptionState {
  switch (status) {
    case 'trialing':
      return 'trialing';
    case 'active':
      return 'active';
    case 'past_due':
      return 'past_due';
    case 'canceled':
      return 'canceled';
    case 'unpaid':
      return 'unpaid';
    case 'incomplete':
    case 'incomplete_expired':
    case 'paused':
      return 'incomplete';
    default:
      return 'pending';
  }
}

export interface EntitlementInput {
  state: SubscriptionState;
  /** End of the period effectively paid. */
  currentPeriodEnd: Date | null;
  now?: Date;
}

/**
 * Whether the user may download / activate. Only paid-up states with a
 * non-expired paid period qualify. past_due gets no access (conservative).
 */
export function hasActiveEntitlement({ state, currentPeriodEnd, now = new Date() }: EntitlementInput): boolean {
  if (state !== 'active' && state !== 'trialing') return false;
  return currentPeriodEnd !== null && currentPeriodEnd.getTime() > now.getTime();
}

export interface PurchaseEntitlementInput {
  paymentStatus: string;
  refundedAt: Date | null;
  disputedAt: Date | null;
}

/** One-time (lifetime) purchase: no period end. Revoked on refund or dispute. */
export function hasPurchaseEntitlement({ paymentStatus, refundedAt, disputedAt }: PurchaseEntitlementInput): boolean {
  return paymentStatus === 'paid' && refundedAt === null && disputedAt === null;
}

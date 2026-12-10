import { z } from 'zod';

export const CHECKOUT_PLAN_IDS = ['mensal', 'anual', 'vitalicio'] as const;
export type CheckoutPlanId = (typeof CHECKOUT_PLAN_IDS)[number];

// Client sends only the plan id. Prices are resolved server-side.
export const checkoutRequestSchema = z.object({ plan: z.enum(CHECKOUT_PLAN_IDS) }).strict();

// First access after payment: the Checkout Session id (only the buyer's browser receives it) + the chosen password.
export const claimRequestSchema = z
  .object({
    sessionId: z.string().regex(/^cs_(test|live)_[A-Za-z0-9]{10,}$/),
    password: z.string().min(8).max(72),
  })
  .strict();

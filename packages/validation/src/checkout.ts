import { z } from 'zod';

export const CHECKOUT_PLAN_IDS = ['mensal', 'anual', 'vitalicio'] as const;
export type CheckoutPlanId = (typeof CHECKOUT_PLAN_IDS)[number];

// Client sends only the plan id. Prices are resolved server-side.
export const checkoutRequestSchema = z.object({ plan: z.enum(CHECKOUT_PLAN_IDS) }).strict();

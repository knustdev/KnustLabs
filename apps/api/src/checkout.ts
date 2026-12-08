import type { FastifyInstance } from 'fastify';
import Stripe from 'stripe';
import { checkoutRequestSchema, type CheckoutPlanId, type ServerEnv } from '@knust/validation';

export type StripeCheckoutClient = {
  checkout: {
    sessions: {
      create(params: Stripe.Checkout.SessionCreateParams): Promise<{ url: string | null }>;
    };
  };
};

export const PRICE_ENV_BY_PLAN = {
  mensal: 'STRIPE_PRICE_MENSAL',
  anual: 'STRIPE_PRICE_ANUAL',
  vitalicio: 'STRIPE_PRICE_VITALICIO',
} as const satisfies Record<CheckoutPlanId, keyof ServerEnv>;

const UNAVAILABLE = { error: { code: 'checkout_unavailable', message: 'Checkout unavailable for this plan' } };

// Returns null when the plan price or the success/cancel URLs are not configured.
export function buildCheckoutParams(planId: CheckoutPlanId, env: ServerEnv): Stripe.Checkout.SessionCreateParams | null {
  const price = env[PRICE_ENV_BY_PLAN[planId]];
  const { CHECKOUT_SUCCESS_URL: successUrl, CHECKOUT_CANCEL_URL: cancelUrl } = env;
  if (!price || !successUrl || !cancelUrl) return null;

  const hashAt = successUrl.indexOf('#');
  const base = hashAt === -1 ? successUrl : successUrl.slice(0, hashAt);
  const fragment = hashAt === -1 ? '' : successUrl.slice(hashAt);
  const separator = base.includes('?') ? '&' : '?';
  const shared: Stripe.Checkout.SessionCreateParams = {
    ui_mode: 'hosted_page',
    line_items: [{ price, quantity: 1 }],
    success_url: `${base}${separator}session_id={CHECKOUT_SESSION_ID}${fragment}`,
    cancel_url: cancelUrl,
    billing_address_collection: 'auto',
    phone_number_collection: { enabled: true },
    automatic_tax: { enabled: false },
    allow_promotion_codes: true,
    submit_type: 'auto',
    name_collection: { individual: { enabled: true, optional: true } },
    integration_identifier: 'hosted_web_0001',
    origin_context: 'web',
    metadata: { plan_id: planId },
  };

  if (planId === 'vitalicio') return { ...shared, mode: 'payment' };
  return { ...shared, mode: 'subscription', payment_method_collection: 'always' };
}

type StripeErrorInfo = { type: string; code?: string; requestId?: string };

function stripeErrorInfo(err: unknown): StripeErrorInfo | null {
  if (err instanceof Stripe.errors.StripeError) {
    return { type: err.type, code: err.code, requestId: err.requestId };
  }
  if (typeof err !== 'object' || err === null) return null;
  const { type, code, requestId } = err as Record<string, unknown>;
  if (typeof type !== 'string' || !type.startsWith('Stripe')) return null;
  return {
    type,
    code: typeof code === 'string' ? code : undefined,
    requestId: typeof requestId === 'string' ? requestId : undefined,
  };
}

export function registerCheckoutRoutes(
  app: FastifyInstance,
  deps: { env: ServerEnv; stripe?: StripeCheckoutClient },
): void {
  app.post('/checkout/sessions', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (req, reply) => {
    const parsed = checkoutRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'request_error', message: 'Invalid checkout request' } });
    }

    const params = buildCheckoutParams(parsed.data.plan, deps.env);
    if (!deps.stripe || !params) return reply.status(503).send(UNAVAILABLE);

    try {
      const session = await deps.stripe.checkout.sessions.create(params);
      if (!session.url) throw new Error('Stripe checkout session without url');
      return reply.send({ url: session.url });
    } catch (err) {
      const info = stripeErrorInfo(err);
      if (!info) throw err;
      req.log.error({ stripe: info }, 'stripe checkout session failed');
      return reply.status(502).send({ error: { code: 'payment_provider_error', message: 'Payment provider error' } });
    }
  });
}

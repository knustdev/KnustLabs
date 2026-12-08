import { createClient } from '@supabase/supabase-js';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { hasActiveEntitlement, hasPurchaseEntitlement, mapStripeStatus } from '@knust/shared';
import type { ServerEnv } from '@knust/validation';
import type { BillingStore } from './billing/store.js';

/** Resolves a bearer token to a verified email, or null. */
export type AuthVerifier = (token: string) => Promise<{ email: string } | null>;

export type StripePortalClient = {
  billingPortal: { sessions: { create(params: { customer: string; return_url: string }): Promise<{ url: string }> } };
};

const UNAUTHORIZED = { error: { code: 'unauthorized', message: 'Authentication required' } };
const UNAVAILABLE = { error: { code: 'account_unavailable', message: 'Account service unavailable' } };

/** Supabase Auth: the token proves the e-mail, and only a confirmed e-mail counts. */
export function createSupabaseAuth(url: string, anonKey: string): AuthVerifier {
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return async (token) => {
    const { data, error } = await client.auth.getUser(token);
    const user = data.user;
    if (error || !user?.email || !user.email_confirmed_at) return null;
    return { email: user.email.toLowerCase() };
  };
}

export interface Entitlement {
  active: boolean;
  kind: 'subscription' | 'lifetime' | null;
  planId: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

export async function resolveEntitlement(store: BillingStore, email: string, now = new Date()): Promise<Entitlement> {
  const { subscriptions, purchases } = await store.getAccess(email);
  const lifetime = purchases.find((p) => hasPurchaseEntitlement(p));
  if (lifetime) {
    return { active: true, kind: 'lifetime', planId: lifetime.planId, currentPeriodEnd: null, cancelAtPeriodEnd: false };
  }
  const sub = subscriptions.find((s) =>
    hasActiveEntitlement({ state: mapStripeStatus(s.status), currentPeriodEnd: s.currentPeriodEnd, now }),
  );
  if (sub) {
    return {
      active: true,
      kind: 'subscription',
      planId: sub.planId,
      currentPeriodEnd: sub.currentPeriodEnd?.toISOString() ?? null,
      cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
    };
  }
  return { active: false, kind: null, planId: null, currentPeriodEnd: null, cancelAtPeriodEnd: false };
}

export function registerAccountRoutes(
  app: FastifyInstance,
  deps: { env: ServerEnv; stripe?: Partial<StripePortalClient>; store?: BillingStore; auth?: AuthVerifier },
): void {
  async function authenticate(req: FastifyRequest, reply: FastifyReply): Promise<string | null> {
    if (!deps.auth || !deps.store) {
      void reply.status(503).send(UNAVAILABLE);
      return null;
    }
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const user = token ? await deps.auth(token) : null;
    if (!user) {
      void reply.status(401).send(UNAUTHORIZED);
      return null;
    }
    return user.email;
  }
  const limit = { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } };

  app.get('/me/entitlement', limit, async (req, reply) => {
    const email = await authenticate(req, reply);
    if (!email) return reply;
    return reply.send(await resolveEntitlement(deps.store!, email));
  });

  // Customer Portal for subscribers. Lifetime purchases have no Stripe customer to manage.
  app.post('/billing/portal', limit, async (req, reply) => {
    const email = await authenticate(req, reply);
    if (!email) return reply;
    const returnUrl = deps.env.PORTAL_RETURN_URL;
    if (!deps.stripe?.billingPortal || !returnUrl) return reply.status(503).send(UNAVAILABLE);
    const { subscriptions } = await deps.store!.getAccess(email);
    const customer = subscriptions.find((s) => s.stripeCustomerId)?.stripeCustomerId;
    if (!customer) {
      return reply.status(404).send({ error: { code: 'no_billing_account', message: 'No subscription to manage' } });
    }
    const session = await deps.stripe.billingPortal.sessions.create({ customer, return_url: returnUrl });
    return reply.send({ url: session.url });
  });
}

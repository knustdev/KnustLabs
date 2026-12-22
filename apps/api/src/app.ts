import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import type { ServerEnv } from '@knust/validation';
import { createSupabaseStore, createSupabaseTemplateSource, type BillingStore } from './billing/store.js';
import { createSupabaseAuth, registerAccountRoutes, type AuthVerifier, type StripePortalClient } from './account.js';
import type { TemplateSource } from './setup-copy.js';
import { createSupabaseAccountAdmin, registerClaimRoutes, type AccountAdmin, type StripeClaimClient } from './claim.js';
import { registerCheckoutRoutes, type StripeCheckoutClient } from './checkout.js';
import { registerWebhookRoutes, type StripeWebhookClient, type WebhookSalesAlerts } from './webhooks.js';
import { createSupabaseSalesAlertStore } from './billing/sales-alerts-store.js';
import { createSalesAlertDispatcher } from './sales-alerts.js';
import { registerSalesAlertRoutes } from './sales-alerts-routes.js';
import { createSupabaseLeadStore, type LeadStore } from './billing/leads-store.js';
import { createLeadNotifier, registerLeadRetryRoute, registerLeadRoutes, type LeadNotifier } from './leads.js';

export interface AppDeps {
  stripe?: StripeCheckoutClient & Partial<StripeWebhookClient> & Partial<StripePortalClient> & Partial<StripeClaimClient>;
  admin?: AccountAdmin;
  auth?: AuthVerifier;
  template?: TemplateSource;
  store?: BillingStore;
  salesAlerts?: WebhookSalesAlerts;
  leads?: { store: LeadStore; notifier: LeadNotifier; now?: () => Date; honeypotDelayMs?: number; alertBudgetMs?: number };
}

export async function buildApp(env: ServerEnv, deps: AppDeps = {}): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV === 'test' ? false : { redact: ['req.headers.authorization', 'req.headers.cookie'] },
    bodyLimit: 1_048_576,
    trustProxy: env.TRUST_PROXY,
  });

  await app.register(helmet);
  await app.register(cors, { origin: env.API_ALLOWED_ORIGINS, credentials: true });
  await app.register(rateLimit, { max: 120, timeWindow: '1 minute' });

  app.get('/health', async () => ({ status: 'ok' }));

  const stripe = deps.stripe ?? (env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY) : undefined);
  registerCheckoutRoutes(app, { env, stripe });

  const store =
    deps.store ??
    (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
      ? createSupabaseStore(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
      : undefined);
  const serviceDb =
    env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
      ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
      : undefined;
  const alertStore = serviceDb ? createSupabaseSalesAlertStore(serviceDb) : undefined;
  const salesAlerts =
    deps.salesAlerts ??
    (alertStore ? { store: alertStore, dispatcher: createSalesAlertDispatcher({ store: alertStore, env }) } : undefined);
  registerWebhookRoutes(app, { env, stripe, store, salesAlerts });
  registerSalesAlertRoutes(app, { env, dispatcher: salesAlerts?.dispatcher });
  const leadStore = deps.leads?.store ?? (serviceDb ? createSupabaseLeadStore(serviceDb) : undefined);
  const leadNotifier = deps.leads?.notifier ?? (leadStore ? createLeadNotifier({ store: leadStore, env }) : undefined);
  registerLeadRoutes(app, { env, store: leadStore, notifier: leadNotifier, now: deps.leads?.now, honeypotDelayMs: deps.leads?.honeypotDelayMs, alertBudgetMs: deps.leads?.alertBudgetMs });
  registerLeadRetryRoute(app, { env, store: leadStore, notifier: leadNotifier });
  const auth = deps.auth ?? (env.SUPABASE_URL && env.SUPABASE_ANON_KEY ? createSupabaseAuth(env.SUPABASE_URL, env.SUPABASE_ANON_KEY) : undefined);
  const template =
    deps.template ??
    (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
      ? createSupabaseTemplateSource(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
      : undefined);
  registerAccountRoutes(app, { env, stripe, store, auth, template });
  const admin =
    deps.admin ??
    (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
      ? createSupabaseAccountAdmin(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
      : undefined);
  registerClaimRoutes(app, { env, stripe, admin, store });

  // Consistent error shape; never leak internals on 5xx.
  app.setErrorHandler((err: { statusCode?: number; message: string }, req, reply) => {
    const status = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    if (status >= 500) req.log.error({ err }, 'unhandled error');
    reply.status(status).send({
      error: { code: status >= 500 ? 'internal_error' : 'request_error', message: status >= 500 ? 'Internal error' : err.message },
    });
  });
  app.setNotFoundHandler((_req, reply) => {
    reply.status(404).send({ error: { code: 'not_found', message: 'Not found' } });
  });

  return app;
}

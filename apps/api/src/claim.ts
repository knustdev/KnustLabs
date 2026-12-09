import { createClient } from '@supabase/supabase-js';
import type { FastifyInstance } from 'fastify';
import { claimRequestSchema, type ServerEnv } from '@knust/validation';
import type { BillingStore } from './billing/store.js';

export type StripeClaimClient = {
  checkout: {
    sessions: {
      retrieve?(id: string): Promise<{
        status: string | null;
        created?: number;
        payment_status: string;
        customer_details?: { email?: string | null } | null;
      }>;
    };
  };
};

/**
 * Creates the account. Never touches an existing one: the checkout e-mail is typed by the buyer and not verified,
 * so it must not let anyone set the password of an account they do not own. Server only (service role).
 */
export type AccountAdmin = (email: string, password: string) => Promise<'created' | 'exists'>;

export function createSupabaseAccountAdmin(url: string, serviceRoleKey: string): AccountAdmin {
  const db = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return async (email, password) => {
    const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (!created.error) return 'created';
    if (created.error.code === 'email_exists') return 'exists';
    throw new Error(`createUser failed (${created.error.code ?? created.error.status})`);
  };
}

/** Claim only within this window after the Checkout Session was created. */
const MAX_SESSION_AGE_S = 24 * 3600;

const UNAVAILABLE = { error: { code: 'account_unavailable', message: 'Account service unavailable' } };

/**
 * First access without e-mail verification: a paid Checkout Session proves the e-mail, so the buyer
 * sets a password right after paying. Public sign-up stays disabled in Supabase Auth.
 */
export function registerClaimRoutes(
  app: FastifyInstance,
  deps: { env: ServerEnv; stripe?: Partial<StripeClaimClient>; admin?: AccountAdmin; store?: BillingStore },
): void {
  app.post('/account/claim', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (req, reply) => {
    const parsed = claimRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'request_error', message: 'Invalid request' } });
    }
    if (!deps.stripe?.checkout?.sessions.retrieve || !deps.admin || !deps.store) return reply.status(503).send(UNAVAILABLE);

    let session;
    try {
      session = await deps.stripe.checkout.sessions.retrieve(parsed.data.sessionId);
    } catch {
      return reply.status(404).send({ error: { code: 'session_not_found', message: 'Payment not found' } });
    }
    const email = session.customer_details?.email?.toLowerCase();
    if (!email) return reply.status(404).send({ error: { code: 'session_not_found', message: 'Payment not found' } });
    const paid = session.status === 'complete' && (session.payment_status === 'paid' || session.payment_status === 'no_payment_required');
    if (!paid) return reply.status(409).send({ error: { code: 'payment_pending', message: 'Payment not confirmed yet' } });

    if (session.created && Date.now() / 1000 - session.created > MAX_SESSION_AGE_S) {
      return reply.status(409).send({ error: { code: 'session_expired', message: 'Payment session too old; sign in instead' } });
    }

    // One claim per paid session: the session id sits in the return URL, so it must not reset a password twice.
    if (!(await deps.store.claimSession(parsed.data.sessionId, email))) {
      return reply.status(409).send({ error: { code: 'already_claimed', message: 'Account already created for this payment' } });
    }
    try {
      const result = await deps.admin(email, parsed.data.password);
      if (result === 'exists') {
        await deps.store.releaseClaim(parsed.data.sessionId);
        return reply.status(409).send({ error: { code: 'account_exists', message: 'Account already exists; sign in' } });
      }
      return reply.send({ ok: true });
    } catch (err) {
      await deps.store.releaseClaim(parsed.data.sessionId);
      throw err;
    }
  });
}

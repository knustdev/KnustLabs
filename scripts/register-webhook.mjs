// Usage: node --env-file=.env scripts/register-webhook.mjs https://<api-host>/webhooks/stripe
// Creates the Stripe (test-mode key) webhook endpoint with the exact events and writes the
// signing secret to .env.production.local (gitignored). The secret is never printed.
import { appendFileSync } from 'node:fs';
import Stripe from 'stripe';

const url = process.argv[2];
const key = process.env.STRIPE_SECRET_KEY;
if (!url?.startsWith('https://') || !url.endsWith('/webhooks/stripe')) throw new Error('pass https://<host>/webhooks/stripe');
if (!key) throw new Error('STRIPE_SECRET_KEY missing');

const EVENTS = [
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'checkout.session.async_payment_failed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'charge.refunded',
  'charge.dispute.created',
  'invoice.paid',
];
const stripe = new Stripe(key);
const existing = (await stripe.webhookEndpoints.list({ limit: 100 })).data.find((e) => e.url === url);
if (existing) {
  console.error(`endpoint already exists: ${existing.id} (secret only shown at creation; delete it to recreate)`);
} else {
  const ep = await stripe.webhookEndpoints.create({ url, enabled_events: EVENTS, description: 'Knust AI Setup API' });
  appendFileSync(new URL('../.env.production.local', import.meta.url), `STRIPE_WEBHOOK_SECRET=${ep.secret}\n`);
  console.error(`created ${ep.id}; secret saved to .env.production.local`);
}

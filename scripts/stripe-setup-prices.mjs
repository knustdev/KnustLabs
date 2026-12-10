// Idempotent catalog setup for the mode of STRIPE_SECRET_KEY (sk_test_ or live key).
// Usage: node --env-file=.env scripts/stripe-setup-prices.mjs
// Prints STRIPE_PRICE_* ids (not secrets). A price with another amount is replaced and the old one archived.
import Stripe from 'stripe';

const key = process.env.STRIPE_SECRET_KEY;
if (!key) throw new Error('STRIPE_SECRET_KEY missing');
const stripe = new Stripe(key);

const CATALOG = [
  { id: 'mensal', name: 'Knust AI Setup Mensal', cents: 4990, interval: 'month' },
  { id: 'anual', name: 'Knust AI Setup Anual', cents: 59880, interval: 'year' },
  { id: 'vitalicio', name: 'Knust AI Setup Vitalicio', cents: 17000, interval: null },
];

console.error(`mode: ${key.startsWith('sk_test') || key.startsWith('rk_test') ? 'TEST' : 'LIVE'}`);
for (const p of CATALOG) {
  const lookup_key = `knust_${p.id}`;
  const [current] = (await stripe.prices.list({ lookup_keys: [lookup_key], active: true, limit: 1 })).data;
  let price = current;
  const sameInterval = (price?.recurring?.interval ?? null) === p.interval;
  if (!price || price.unit_amount !== p.cents || price.currency !== 'brl' || !sameInterval) {
    const product = price ? price.product : (await stripe.products.create({ name: p.name, metadata: { plan_id: p.id } })).id;
    price = await stripe.prices.create({
      product: typeof product === 'string' ? product : product.id,
      currency: 'brl',
      unit_amount: p.cents,
      lookup_key,
      transfer_lookup_key: true,
      ...(p.interval ? { recurring: { interval: p.interval } } : {}),
    });
    if (current) await stripe.prices.update(current.id, { active: false });
  }
  console.error(`STRIPE_PRICE_${p.id.toUpperCase()}=${price.id}`);
}

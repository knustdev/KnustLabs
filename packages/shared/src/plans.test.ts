import { describe, expect, it } from 'vitest';
import { PLANS, formatPrice, planCheckoutState, type Plan } from './plans.js';

describe('PLANS catalog', () => {
  it('has one monthly and one yearly plan with unique ids', () => {
    expect(PLANS.map((p) => p.interval).sort()).toEqual(['month', 'year']);
    expect(new Set(PLANS.map((p) => p.id)).size).toBe(PLANS.length);
  });

  it('publishes no invented prices or Stripe ids', () => {
    for (const p of PLANS) {
      expect(p.priceCents).toBeNull();
      expect(p.stripePriceId).toBeNull();
    }
  });

  it('is unavailable for checkout while pricing is pending', () => {
    for (const p of PLANS) expect(planCheckoutState(p)).toBe('unavailable');
  });
});

describe('planCheckoutState', () => {
  const base: Plan = {
    id: 'x',
    interval: 'month',
    name: 'X',
    priceCents: 1000,
    currency: 'BRL',
    stripePriceId: 'price_test',
    benefits: [],
    terms: [],
  };

  it('is ready only with both price and Stripe price id', () => {
    expect(planCheckoutState(base)).toBe('ready');
    expect(planCheckoutState({ ...base, priceCents: null })).toBe('unavailable');
    expect(planCheckoutState({ ...base, stripePriceId: null })).toBe('unavailable');
  });

  it('rejects non-positive prices', () => {
    expect(planCheckoutState({ ...base, priceCents: 0 })).toBe('unavailable');
  });
});

describe('formatPrice', () => {
  it('shows a placeholder when pending', () => {
    expect(formatPrice(null, 'BRL')).toBe('A definir');
  });

  it('formats cents in pt-BR', () => {
    expect(formatPrice(4990, 'BRL')).toMatch(/49,90/);
  });
});

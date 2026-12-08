import { describe, expect, it } from 'vitest';
import { PLANS, formatPrice, monthlyEquivalentCents, planCheckoutState, savingsCents, type Plan } from './plans.js';

describe('PLANS catalog', () => {
  it('has monthly, yearly and lifetime plans with unique ids', () => {
    expect(PLANS.map((p) => p.id)).toEqual(['mensal', 'anual', 'vitalicio']);
    expect(PLANS.map((p) => p.interval).sort()).toEqual(['month', 'once', 'year']);
    expect(new Set(PLANS.map((p) => p.id)).size).toBe(PLANS.length);
  });

  it('publishes the agreed prices and no Stripe ids', () => {
    expect(PLANS.map((p) => p.priceCents)).toEqual([6990, 70000, 17000]);
    for (const p of PLANS) {
      expect(p).not.toHaveProperty('stripePriceId');
      expect(planCheckoutState(p)).toBe('ready');
    }
  });
});

describe('planCheckoutState', () => {
  const base: Plan = {
    id: 'x',
    interval: 'month',
    name: 'X',
    priceCents: 1000,
    currency: 'BRL',
    benefits: [],
    terms: [],
  };

  it('is ready only with a price', () => {
    expect(planCheckoutState(base)).toBe('ready');
    expect(planCheckoutState({ ...base, priceCents: null })).toBe('unavailable');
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

describe('annual promotion', () => {
  const annual = PLANS.find((p) => p.id === 'anual')!;
  const monthly = PLANS.find((p) => p.id === 'mensal')!;

  it('compares the yearly price with twelve monthly payments', () => {
    expect(annual.compareAtCents).toBe(monthly.priceCents! * 12);
    expect(savingsCents(annual)).toBe(83880 - 70000);
    expect(monthlyEquivalentCents(annual)).toBe(5833);
  });

  it('has no promotion on the other plans', () => {
    expect(savingsCents(monthly)).toBe(0);
    expect(monthlyEquivalentCents(monthly)).toBeNull();
  });
});

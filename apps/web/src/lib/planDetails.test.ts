import { PLANS, type Plan } from '@knust/shared';
import { describe, expect, it } from 'vitest';
import { buildPlanDetails } from './planDetails';

const base = PLANS[0]!;

describe('buildPlanDetails', () => {
  it('keeps checkout unavailable while price and Stripe id are missing', () => {
    const d = buildPlanDetails(base);
    expect(d.ready).toBe(false);
    expect(d.checkoutLabel).toBe('Contratação em breve');
    expect(d.priceLabel).toBe('A definir');
    expect(d.intervalLabel).toBeNull();
    expect(d.title).toBe(`Plano ${base.name}`);
    expect(d.benefits).toEqual(base.benefits);
  });

  it('is ready only with price and Stripe price id', () => {
    const ready: Plan = { ...base, priceCents: 1000, stripePriceId: 'price_x' };
    const d = buildPlanDetails(ready);
    expect(d.ready).toBe(true);
    expect(d.checkoutLabel).toBe('Contratar');
    expect(d.intervalLabel).toBe('por mês');
    expect(buildPlanDetails({ ...ready, stripePriceId: null }).ready).toBe(false);
  });
});

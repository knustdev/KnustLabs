import { PLANS, type Plan } from '@knust/shared';
import { describe, expect, it } from 'vitest';
import { buildPlanDetails } from './planDetails';

const base = PLANS[0]!;

describe('buildPlanDetails', () => {
  it('shows real price and enables checkout', () => {
    const d = buildPlanDetails(base);
    expect(d.ready).toBe(true);
    expect(d.checkoutLabel).toBe('Contratar');
    expect(d.priceLabel).toMatch(/49,90/);
    expect(d.intervalLabel).toBe('por mês');
    expect(d.title).toBe(`Plano ${base.name}`);
    expect(d.benefits).toEqual(base.benefits);
  });

  it('describes the lifetime plan as one-off', () => {
    const d = buildPlanDetails(PLANS.find((p) => p.id === 'vitalicio')!);
    expect(d.intervalLabel).toBe('pagamento único');
    expect(d.description).toMatch(/único/);
  });

  it('shows no promotion on the annual plan', () => {
    const d = buildPlanDetails(PLANS.find((p) => p.id === 'anual')!);
    expect(d.priceLabel).toMatch(/598,80/);
    expect(d.compareAtLabel).toBeNull();
    expect(d.savingsLabel).toBeNull();
    expect(d.badge).toBeNull();
  });

  it('stays unavailable without a price', () => {
    const d = buildPlanDetails({ ...base, priceCents: null } as Plan);
    expect(d.ready).toBe(false);
    expect(d.checkoutLabel).toBe('Contratação em breve');
    expect(d.intervalLabel).toBeNull();
  });
});

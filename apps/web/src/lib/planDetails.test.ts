import { PLANS, type Plan } from '@knust/shared';
import { describe, expect, it } from 'vitest';
import { buildPlanDetails } from './planDetails';

const base = PLANS[0]!;

describe('buildPlanDetails', () => {
  it('shows real price and enables checkout', () => {
    const d = buildPlanDetails(base);
    expect(d.ready).toBe(true);
    expect(d.checkoutLabel).toBe('Contratar');
    expect(d.priceLabel).toMatch(/69,90/);
    expect(d.intervalLabel).toBe('por mês');
    expect(d.title).toBe(`Plano ${base.name}`);
    expect(d.benefits).toEqual(base.benefits);
  });

  it('describes the lifetime plan as one-off', () => {
    const d = buildPlanDetails(PLANS.find((p) => p.id === 'vitalicio')!);
    expect(d.intervalLabel).toBe('pagamento único');
    expect(d.description).toMatch(/único/);
  });

  it('shows the annual promotion', () => {
    const d = buildPlanDetails(PLANS.find((p) => p.id === 'anual')!);
    expect(d.compareAtLabel).toMatch(/838,80/);
    expect(d.savingsLabel).toMatch(/138,80/);
    expect(d.monthlyEquivalentLabel).toMatch(/58,33/);
    expect(d.badge).toMatch(/700/);
    expect(buildPlanDetails(base).compareAtLabel).toBeNull();
  });

  it('stays unavailable without a price', () => {
    const d = buildPlanDetails({ ...base, priceCents: null } as Plan);
    expect(d.ready).toBe(false);
    expect(d.checkoutLabel).toBe('Contratação em breve');
    expect(d.intervalLabel).toBeNull();
  });
});

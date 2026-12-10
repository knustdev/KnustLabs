import { describe, expect, it } from 'vitest';
import { CHECKOUT_PLAN_IDS, checkoutRequestSchema } from './checkout.js';

describe('checkoutRequestSchema', () => {
  it('accepts every plan in the allowlist', () => {
    expect(CHECKOUT_PLAN_IDS).toEqual(['mensal', 'anual', 'vitalicio']);
    for (const plan of CHECKOUT_PLAN_IDS) {
      expect(checkoutRequestSchema.safeParse({ plan }).success).toBe(true);
    }
  });

  it('rejects a plan outside the allowlist', () => {
    expect(checkoutRequestSchema.safeParse({ plan: 'gratis' }).success).toBe(false);
    expect(checkoutRequestSchema.safeParse({ plan: 'MENSAL' }).success).toBe(false);
  });

  it.each([['price'], ['priceId'], ['amount']])('rejects extra key %s', (key) => {
    const result = checkoutRequestSchema.safeParse({ plan: 'mensal', [key]: 'x' });
    expect(result.success).toBe(false);
  });

  it('rejects a missing body or missing plan', () => {
    expect(checkoutRequestSchema.safeParse(undefined).success).toBe(false);
    expect(checkoutRequestSchema.safeParse(null).success).toBe(false);
    expect(checkoutRequestSchema.safeParse({}).success).toBe(false);
  });
});

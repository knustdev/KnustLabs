import { describe, expect, it } from 'vitest';
import { hasActiveEntitlement, hasPurchaseEntitlement, mapStripeStatus } from './subscription.js';

const future = new Date('2030-01-01');
const now = new Date('2026-12-07');

describe('mapStripeStatus', () => {
  it('maps known statuses', () => {
    expect(mapStripeStatus('active')).toBe('active');
    expect(mapStripeStatus('incomplete_expired')).toBe('incomplete');
  });
  it('fails closed on unknown', () => {
    expect(mapStripeStatus('weird')).toBe('pending');
  });
});

describe('hasActiveEntitlement', () => {
  it('grants active with future period', () => {
    expect(hasActiveEntitlement({ state: 'active', currentPeriodEnd: future, now })).toBe(true);
  });
  it('denies expired period', () => {
    expect(hasActiveEntitlement({ state: 'active', currentPeriodEnd: new Date('2020-01-01'), now })).toBe(false);
  });
  it('denies past_due, unpaid, canceled, missing period', () => {
    for (const state of ['past_due', 'unpaid', 'canceled', 'pending', 'incomplete'] as const) {
      expect(hasActiveEntitlement({ state, currentPeriodEnd: future, now })).toBe(false);
    }
    expect(hasActiveEntitlement({ state: 'active', currentPeriodEnd: null, now })).toBe(false);
  });
});

describe('hasPurchaseEntitlement', () => {
  const base = { paymentStatus: 'paid', refundedAt: null, disputedAt: null };
  it('grants lifetime access when paid and untouched (no period end)', () => {
    expect(hasPurchaseEntitlement(base)).toBe(true);
  });
  it.each(['unpaid', 'failed', 'pending', ''])('denies payment_status %j', (paymentStatus) => {
    expect(hasPurchaseEntitlement({ ...base, paymentStatus })).toBe(false);
  });
  it('denies when refunded', () => {
    expect(hasPurchaseEntitlement({ ...base, refundedAt: new Date() })).toBe(false);
  });
  it('denies when disputed', () => {
    expect(hasPurchaseEntitlement({ ...base, disputedAt: new Date() })).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import type { Entitlement } from '../lib/account';
import { entitlementOutcome, RETRY_RESET } from './usePortalData';

// Limite: o efeito do provider (fetch, navigate, setState) não é testado aqui, pois renderToStaticMarkup não roda efeitos; testamos a decisão pura.
describe('entitlementOutcome', () => {
  it('auth error means logout', () => {
    expect(entitlementOutcome({ status: 'error', kind: 'auth', retryable: false })).toEqual({ type: 'logout' });
  });
  it('ready carries the entitlement', () => {
    const data = { active: true } as unknown as Entitlement;
    expect(entitlementOutcome({ status: 'ready', data })).toEqual({ type: 'ready', entitlement: data });
  });
  it('other failures are kept for display, including notAvailable', () => {
    expect(entitlementOutcome({ status: 'notAvailable' })).toEqual({ type: 'failed', error: { status: 'notAvailable' } });
    const e = { status: 'error', kind: 'server', retryable: true } as const;
    expect(entitlementOutcome(e)).toEqual({ type: 'failed', error: e });
  });
});

describe('retry', () => {
  it('resets to loading and clears the previous error', () => {
    expect(RETRY_RESET).toEqual({ status: 'loading', entitlementError: null });
  });
});

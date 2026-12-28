import { beforeEach, describe, expect, it, vi } from 'vitest';

const fake = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  return () => ({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) });
};
const blocked = () => {
  throw new Error('SecurityError');
};

describe('consent', () => {
  beforeEach(() => vi.resetModules());

  it('has no choice and no optional cookies by default', async () => {
    const { optionalCookiesAllowed, readConsent } = await import('./consent');
    expect(readConsent(fake())).toBeNull();
    expect(optionalCookiesAllowed(fake())).toBe(false);
  });

  it('persists each choice; only acceptance allows optional cookies', async () => {
    const { optionalCookiesAllowed, readConsent, saveConsent } = await import('./consent');
    const storage = fake();
    saveConsent('accepted', storage);
    expect(readConsent(storage)).toBe('accepted');
    expect(optionalCookiesAllowed(storage)).toBe(true);
    saveConsent('rejected', storage);
    expect(readConsent(storage)).toBe('rejected');
    expect(optionalCookiesAllowed(storage)).toBe(false);
  });

  it('ignores an unknown stored value', async () => {
    const { readConsent } = await import('./consent');
    expect(readConsent(fake({ 'knust-cookie-consent-v1': 'yes' }))).toBeNull();
  });

  it('survives blocked storage, keeping the choice in memory', async () => {
    const { optionalCookiesAllowed, readConsent, saveConsent } = await import('./consent');
    expect(readConsent(blocked)).toBeNull();
    expect(optionalCookiesAllowed(blocked)).toBe(false);
    saveConsent('rejected', blocked);
    expect(readConsent(blocked)).toBe('rejected');
  });

  it('prefers the new choice over an old stored one when writing fails', async () => {
    const { optionalCookiesAllowed, readConsent, saveConsent } = await import('./consent');
    const full = () => ({
      getItem: () => 'accepted',
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    });
    saveConsent('rejected', full);
    expect(readConsent(full)).toBe('rejected');
    expect(optionalCookiesAllowed(full)).toBe(false);
  });

  it('versions the key, so a new set of optional items can ask again', async () => {
    const { CONSENT_KEY } = await import('./consent');
    expect(CONSENT_KEY).toBe('knust-cookie-consent-v1');
  });
});

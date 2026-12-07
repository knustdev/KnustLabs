import { describe, expect, it } from 'vitest';
import { parseServerEnv } from './env.js';

describe('parseServerEnv', () => {
  it('applies defaults and treats empty strings as unset', () => {
    const env = parseServerEnv({ STRIPE_SECRET_KEY: '' });
    expect(env.API_PORT).toBe(3001);
    expect(env.STRIPE_SECRET_KEY).toBeUndefined();
    expect(env.API_ALLOWED_ORIGINS).toEqual(['http://localhost:5173']);
  });
  it('rejects bad values without leaking them', () => {
    expect(() => parseServerEnv({ API_PORT: 'abc', LICENSE_HASH_PEPPER: 'short' })).toThrow(
      /API_PORT, LICENSE_HASH_PEPPER/,
    );
    expect(() => parseServerEnv({ LICENSE_HASH_PEPPER: 'short' })).not.toThrow(/short/);
  });
});

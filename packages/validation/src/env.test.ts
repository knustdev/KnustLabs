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
  it('treats empty checkout vars as unset and accepts valid ones', () => {
    const empty = parseServerEnv({
      STRIPE_PRICE_MENSAL: '',
      STRIPE_PRICE_ANUAL: '',
      STRIPE_PRICE_VITALICIO: '',
      CHECKOUT_SUCCESS_URL: '',
      CHECKOUT_CANCEL_URL: '',
    });
    expect(empty.STRIPE_PRICE_MENSAL).toBeUndefined();
    expect(empty.CHECKOUT_SUCCESS_URL).toBeUndefined();
    const ok = parseServerEnv({
      STRIPE_PRICE_MENSAL: 'price_123',
      CHECKOUT_SUCCESS_URL: 'https://app.example.com/ok',
      CHECKOUT_CANCEL_URL: 'http://localhost:5173/cancel',
    });
    expect(ok.STRIPE_PRICE_MENSAL).toBe('price_123');
  });
  it('rejects a price id without the price_ prefix', () => {
    expect(() => parseServerEnv({ STRIPE_PRICE_ANUAL: 'prod_123' })).toThrow(/STRIPE_PRICE_ANUAL/);
  });
  it('accepts secret and restricted Stripe keys, rejects publishable keys', () => {
    expect(parseServerEnv({ STRIPE_SECRET_KEY: 'sk_test_x' }).STRIPE_SECRET_KEY).toBe('sk_test_x');
    expect(parseServerEnv({ STRIPE_SECRET_KEY: 'rk_test_x' }).STRIPE_SECRET_KEY).toBe('rk_test_x');
    expect(() => parseServerEnv({ STRIPE_SECRET_KEY: 'pk_test_x' })).toThrow(/STRIPE_SECRET_KEY/);
    expect(() => parseServerEnv({ STRIPE_SECRET_KEY: 'pk_test_x' })).not.toThrow(/pk_test_x/);
  });
  it('rejects a malformed checkout URL', () => {
    expect(() => parseServerEnv({ CHECKOUT_CANCEL_URL: 'not a url' })).toThrow(/CHECKOUT_CANCEL_URL/);
  });
  it('rejects http checkout URLs in production only', () => {
    expect(() =>
      parseServerEnv({ NODE_ENV: 'production', CHECKOUT_SUCCESS_URL: 'http://app.example.com/ok' }),
    ).toThrow(/CHECKOUT_SUCCESS_URL/);
    expect(() =>
      parseServerEnv({ NODE_ENV: 'development', CHECKOUT_SUCCESS_URL: 'http://localhost:5173/ok' }),
    ).not.toThrow();
  });
  it('reports names only for checkout errors', () => {
    const fakeValue = 'sekret-value-123';
    expect(() =>
      parseServerEnv({ NODE_ENV: 'production', CHECKOUT_SUCCESS_URL: `http://x.example.com/?t=${fakeValue}` }),
    ).toThrow(/CHECKOUT_SUCCESS_URL/);
    expect(() =>
      parseServerEnv({ NODE_ENV: 'production', CHECKOUT_SUCCESS_URL: `http://x.example.com/?t=${fakeValue}` }),
    ).not.toThrow(fakeValue);
    expect(() => parseServerEnv({ STRIPE_PRICE_MENSAL: fakeValue })).not.toThrow(fakeValue);
  });
  it('accepts valid sales alert env and defaults the mode to live', () => {
    const env = parseServerEnv({
      RESEND_API_KEY: 're_123',
      SALES_ALERT_EMAIL: 'dono@example.com',
      SALES_ALERT_FROM: 'Alertas <alertas@example.com>',
      CRON_SECRET: 'x'.repeat(16),
    });
    expect(env.RESEND_API_KEY).toBe('re_123');
    expect(env.SALES_ALERT_FROM).toBe('Alertas <alertas@example.com>');
    expect(env.SALES_ALERT_MODE).toBe('live');
    expect(parseServerEnv({ SALES_ALERT_MODE: 'all' }).SALES_ALERT_MODE).toBe('all');
    expect(parseServerEnv({ SALES_ALERT_MODE: '' }).SALES_ALERT_MODE).toBe('live');
  });
  it('treats empty sales alert vars as unset', () => {
    const env = parseServerEnv({ RESEND_API_KEY: '', SALES_ALERT_EMAIL: '', SALES_ALERT_FROM: '', CRON_SECRET: '' });
    expect(env.RESEND_API_KEY).toBeUndefined();
    expect(env.SALES_ALERT_EMAIL).toBeUndefined();
    expect(env.SALES_ALERT_FROM).toBeUndefined();
    expect(env.CRON_SECRET).toBeUndefined();
  });
  it('rejects malformed sales alert env without leaking values', () => {
    const secret = 'sekret-value-456';
    expect(() => parseServerEnv({ RESEND_API_KEY: secret })).toThrow(/RESEND_API_KEY/);
    expect(() => parseServerEnv({ SALES_ALERT_EMAIL: 'nao-e-email' })).toThrow(/SALES_ALERT_EMAIL/);
    expect(() => parseServerEnv({ SALES_ALERT_MODE: 'sempre' })).toThrow(/SALES_ALERT_MODE/);
    expect(() => parseServerEnv({ CRON_SECRET: 'curto' })).toThrow(/CRON_SECRET/);
    expect(() => parseServerEnv({ RESEND_API_KEY: secret })).not.toThrow(secret);
  });
  it('keeps lead intake off unless LEADS_INTAKE_ENABLED is exactly true', () => {
    expect(parseServerEnv({}).LEADS_INTAKE_ENABLED).toBe(false);
    expect(parseServerEnv({ LEADS_INTAKE_ENABLED: '' }).LEADS_INTAKE_ENABLED).toBe(false);
    expect(parseServerEnv({ LEADS_INTAKE_ENABLED: 'false' }).LEADS_INTAKE_ENABLED).toBe(false);
    expect(parseServerEnv({ LEADS_INTAKE_ENABLED: 'true', CRON_SECRET: 'x'.repeat(16) }).LEADS_INTAKE_ENABLED).toBe(true);
    expect(() => parseServerEnv({ LEADS_INTAKE_ENABLED: '1' })).toThrow(/LEADS_INTAKE_ENABLED/);
  });
  it('requires CRON_SECRET when lead intake is on: without the cron nothing is ever purged', () => {
    for (const CRON_SECRET of [undefined, '']) {
      expect(() => parseServerEnv({ LEADS_INTAKE_ENABLED: 'true', CRON_SECRET })).toThrow(/CRON_SECRET/);
    }
  });
  it('parses lead alert env, treating empty values as unset', () => {
    const env = parseServerEnv({ LEAD_ALERT_EMAIL: 'leads@example.com', LEAD_ALERT_FROM: 'Leads <leads@example.com>' });
    expect(env.LEAD_ALERT_EMAIL).toBe('leads@example.com');
    expect(env.LEAD_ALERT_FROM).toBe('Leads <leads@example.com>');
    const empty = parseServerEnv({ LEAD_ALERT_EMAIL: '', LEAD_ALERT_FROM: '' });
    expect(empty.LEAD_ALERT_EMAIL).toBeUndefined();
    expect(empty.LEAD_ALERT_FROM).toBeUndefined();
    expect(() => parseServerEnv({ LEAD_ALERT_EMAIL: 'nao-e-email' })).toThrow(/LEAD_ALERT_EMAIL/);
  });
});

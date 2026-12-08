import { describe, expect, it } from 'vitest';
import { parseServerEnv } from '@knust/validation';
import { buildApp } from './app.js';

const app = await buildApp(parseServerEnv({ NODE_ENV: 'test' }));

describe('api', () => {
  it('GET /health ok with security headers', async () => {
    const res = await app.inject({ url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
  it('404 uses consistent error shape', async () => {
    const res = await app.inject({ url: '/nope' });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('not_found');
  });
  it('CORS preflight allows the configured origin to POST checkout', async () => {
    const res = await app.inject({
      method: 'OPTIONS',
      url: '/checkout/sessions',
      headers: {
        origin: 'http://localhost:5173',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type',
      },
    });
    expect(res.statusCode).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-methods']).toMatch(/POST/);
  });

  it('CORS rejects unknown origin', async () => {
    const res = await app.inject({ url: '/health', headers: { origin: 'https://evil.example' } });
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

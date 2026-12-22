import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const vercel = JSON.parse(readFileSync(fileURLToPath(new URL('../../vercel.json', import.meta.url)), 'utf8')) as {
  rewrites: { source: string; destination: string }[];
};
const API = 'https://knust-api.vercel.app';

/** First rewrite whose source matches the path (Vercel evaluates in order). */
function route(path: string) {
  for (const r of vercel.rewrites) {
    const m = new RegExp(`^${r.source}$`).exec(path);
    if (m) return r.destination.replace('$1', m[1] ?? '');
  }
  return null;
}

describe('vercel.json rewrites', () => {
  it('sends the whole /me and /billing prefixes to the API', () => {
    expect(route('/me/assistant/x')).toBe(`${API}/me/assistant/x`);
    expect(route('/me/license')).toBe(`${API}/me/license`);
    expect(route('/billing/portal')).toBe(`${API}/billing/portal`);
  });

  it('keeps the checkout and claim routes', () => {
    expect(route('/checkout/sessions')).toBe(`${API}/checkout/sessions`);
    expect(route('/account/claim')).toBe(`${API}/account/claim`);
  });

  it('sends the lead form to the API', () => {
    expect(route('/leads')).toBe(`${API}/leads`);
  });

  it('puts the SPA fallback last, after every API rule', () => {
    const last = vercel.rewrites.at(-1);
    expect(last).toEqual({ source: '/(.*)', destination: '/index.html' });
    expect(vercel.rewrites.slice(0, -1).every((r) => r.destination.startsWith(API))).toBe(true);
    expect(route('/conta/licenca')).toBe('/index.html');
  });
});

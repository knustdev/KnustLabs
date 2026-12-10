import { describe, expect, it, vi } from 'vitest';
import { checkoutErrorMessage, createCheckoutSession } from './checkout';

const res = (status: number, body?: unknown) =>
  vi.fn().mockResolvedValue({ ok: status >= 200 && status < 300, status, json: async () => body }) as unknown as typeof fetch;

describe('createCheckoutSession', () => {
  it('posts only the plan and returns the url', async () => {
    const f = res(200, { url: 'https://checkout.stripe.com/c/pay/x' });
    const r = await createCheckoutSession('anual', 'http://api.test/', f);
    expect(r).toEqual({ ok: true, url: 'https://checkout.stripe.com/c/pay/x' });
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(url).toBe('http://api.test/checkout/sessions');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"plan":"anual"}');
  });

  it.each([400, 429, 500, 502, 503])('maps %i to a friendly message', async (s) => {
    const r = await createCheckoutSession('mensal', '', res(s, { error: { code: 'x', message: 'SECRET detail' } }));
    expect(r).toEqual({ ok: false, message: checkoutErrorMessage(s) });
    expect(JSON.stringify(r)).not.toContain('SECRET');
  });

  it('rejects non-https or missing urls', async () => {
    for (const url of ['http://evil.test', 'javascript:alert(1)', undefined]) {
      expect((await createCheckoutSession('mensal', '', res(200, { url }))).ok).toBe(false);
    }
  });

  it('hides network errors', async () => {
    const f = vi.fn().mockRejectedValue(new Error('ECONNREFUSED 10.0.0.1')) as unknown as typeof fetch;
    const r = await createCheckoutSession('mensal', '', f);
    expect(r).toEqual({ ok: false, message: checkoutErrorMessage(null) });
  });
});

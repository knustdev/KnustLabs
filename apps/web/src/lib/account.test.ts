import { describe, expect, it, vi } from 'vitest';
import { downloadSetup, fetchDownloads, fetchEntitlement, fetchLicense, fetchPayments, REMOTE_TIMEOUT_MS, SETUP_FALLBACK_FILENAME } from './account';

const mock = (res: Response | Error) => (async () => { if (res instanceof Error) throw res; return res; }) as unknown as typeof fetch;

describe('downloadSetup', () => {
  it('200 returns blob and filename from content-disposition', async () => {
    const f = mock(new Response('zip', { status: 200, headers: { 'content-disposition': 'attachment; filename="Setup-Knust-KN-ABC123.zip"' } }));
    const r = await downloadSetup('t', f);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.filename).toBe('Setup-Knust-KN-ABC123.zip');
      expect(await r.blob.text()).toBe('zip');
    }
  });

  it('falls back when header is missing or unsafe', async () => {
    const a = await downloadSetup('t', mock(new Response('z', { status: 200 })));
    const b = await downloadSetup('t', mock(new Response('z', { status: 200, headers: { 'content-disposition': 'attachment; filename="../x.zip"' } })));
    expect(a.ok && a.filename).toBe(SETUP_FALLBACK_FILENAME);
    expect(b.ok && b.filename).toBe(SETUP_FALLBACK_FILENAME);
  });

  it('sends the Bearer token', async () => {
    let auth = '';
    const f = (async (_u: string, init?: RequestInit) => {
      auth = (init?.headers as Record<string, string>).authorization ?? '';
      return new Response('z');
    }) as unknown as typeof fetch;
    await downloadSetup('tok', f);
    expect(auth).toBe('Bearer tok');
  });

  it.each([
    [401, 'unauthorized'],
    [403, 'no_access'],
    [429, 'limit'],
    [503, 'unavailable'],
    [500, 'unavailable'],
  ])('status %i maps to %s', async (status, reason) => {
    expect(await downloadSetup('t', mock(new Response('', { status })))).toEqual({ ok: false, reason });
  });

  it('network error maps to network', async () => {
    expect(await downloadSetup('t', mock(new Error('offline')))).toEqual({ ok: false, reason: 'network' });
  });
});

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const lic = { active: true, kind: 'lifetime', planId: 'vitalicio', currentPeriodEnd: null, cancelAtPeriodEnd: false, licensee: 'a@b.c', latestCopy: null, downloadsLast24h: 0, downloadsPerDay: 5 };
const dl = { id: 'KN-1', planId: 'mensal', createdAt: '2026-01-01T00:00:00Z' };
const pay = { kind: 'purchase', planId: 'mensal', status: 'paid', date: '2026-01-01T00:00:00Z', refunded: false, disputed: false };
const ent = { active: true, kind: 'lifetime', planId: 'vitalicio', currentPeriodEnd: null, cancelAtPeriodEnd: false };

describe.each([
  ['fetchDownloads', fetchDownloads, '/me/downloads', { items: [dl] }, [dl]],
  ['fetchPayments', fetchPayments, '/me/payments', { items: [pay] }, [pay]],
  ['fetchLicense', fetchLicense, '/me/license', lic, lic],
  ['fetchEntitlement', fetchEntitlement, '/me/entitlement', ent, ent],
] as const)('%s', (_n, fn, path, body, data) => {
  const call = (res: Response | Error | typeof fetch) => fn('t', typeof res === 'function' ? res : mock(res));

  it('ready: returns data, sends Bearer and an abort signal to the right path', async () => {
    let url = '';
    let init: RequestInit | undefined;
    const f = (async (u: string, i?: RequestInit) => {
      url = u;
      init = i;
      return json(body);
    }) as unknown as typeof fetch;
    expect(await fn('tok', f)).toEqual({ status: 'ready', data });
    expect(url.endsWith(path)).toBe(true);
    expect((init?.headers as Record<string, string>).authorization).toBe('Bearer tok');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it.each([404, 501])('%i is notAvailable (no retry)', async (status) => {
    expect(await call(json({}, status))).toEqual({ status: 'notAvailable' });
  });

  it('401 is auth, not retryable', async () => {
    expect(await call(json({}, 401))).toEqual({ status: 'error', kind: 'auth', httpStatus: 401, retryable: false });
  });

  it('403 is forbidden, not retryable', async () => {
    expect(await call(json({}, 403))).toEqual({ status: 'error', kind: 'forbidden', httpStatus: 403, retryable: false });
  });

  it('429 is retryable and keeps the body error code', async () => {
    const r = await call(json({ error: { code: 'download_limit', message: 'x' } }, 429));
    expect(r).toEqual({ status: 'error', kind: 'server', httpStatus: 429, code: 'download_limit', retryable: true });
  });

  it('500 is a retryable server error', async () => {
    expect(await call(new Response('boom', { status: 500 }))).toEqual({ status: 'error', kind: 'server', httpStatus: 500, retryable: true });
  });

  it('fetch failure is a retryable network error', async () => {
    expect(await call(new TypeError('offline'))).toEqual({ status: 'error', kind: 'network', retryable: true });
  });

  it('200 with an HTML fallback body is invalid_response, never ready or empty', async () => {
    const r = await call(new Response('<!doctype html><html></html>', { status: 200, headers: { 'content-type': 'text/html' } }));
    expect(r).toEqual({ status: 'error', kind: 'invalid_response', httpStatus: 200, retryable: false });
  });

  it('200 with JSON in the wrong shape is invalid_response', async () => {
    expect(await call(json({ nope: 1 }))).toMatchObject({ status: 'error', kind: 'invalid_response' });
  });

  it('timeout after 10 s aborts and is retryable', async () => {
    vi.useFakeTimers();
    try {
      const hang = ((_u: string, i?: RequestInit) =>
        new Promise((_res, rej) => i?.signal?.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))))) as unknown as typeof fetch;
      const p = call(hang);
      await vi.advanceTimersByTimeAsync(REMOTE_TIMEOUT_MS);
      expect(await p).toEqual({ status: 'error', kind: 'timeout', retryable: true });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('empty list', () => {
  it('a valid empty items array is ready with no rows (never an error)', async () => {
    expect(await fetchDownloads('t', mock(json({ items: [] })))).toEqual({ status: 'ready', data: [] });
  });
});

describe('element validation', () => {
  it('null planId is valid in downloads and payments (nullable in the API)', async () => {
    expect(await fetchDownloads('t', mock(json({ items: [{ ...dl, planId: null }] })))).toMatchObject({ status: 'ready' });
    expect(await fetchPayments('t', mock(json({ items: [{ ...pay, planId: null }] })))).toMatchObject({ status: 'ready' });
  });

  it.each([
    ['createdAt not a string', { ...dl, createdAt: 5 }],
    ['planId missing', { id: 'x', createdAt: 'y' }],
    ['null element', null],
  ])('downloads: %s is invalid_response', async (_n, el) => {
    expect(await fetchDownloads('t', mock(json({ items: [dl, el] })))).toMatchObject({ status: 'error', kind: 'invalid_response' });
  });

  it.each([
    ['status object', { ...pay, status: {} }],
    ['refunded not boolean', { ...pay, refunded: 'no' }],
    ['date missing', { ...pay, date: undefined }],
    ['unknown kind', { ...pay, kind: 'x' }],
  ])('payments: %s is invalid_response', async (_n, el) => {
    expect(await fetchPayments('t', mock(json({ items: [el] })))).toMatchObject({ status: 'error', kind: 'invalid_response' });
  });

  it('payments: status "__proto__" string is accepted (label guarded in UI)', async () => {
    const r = await fetchPayments('t', mock(new Response(JSON.stringify({ items: [{ ...pay, status: '__proto__' }] }))));
    expect(r.status).toBe('ready');
  });

  it('license: non-numeric downloads is invalid_response', async () => {
    expect(await fetchLicense('t', mock(json({ ...lic, downloadsPerDay: 'x' })))).toMatchObject({ kind: 'invalid_response' });
  });
});

describe('abort while reading body', () => {
  it('timeout during res.json() is timeout, not invalid_response', async () => {
    vi.useFakeTimers();
    try {
      const f = ((_u: string, i?: RequestInit) =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: () => new Promise((_r, rej) => i?.signal?.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError')))),
        })) as unknown as typeof fetch;
      const p = fetchDownloads('t', f);
      await vi.advanceTimersByTimeAsync(REMOTE_TIMEOUT_MS);
      expect(await p).toEqual({ status: 'error', kind: 'timeout', retryable: true });
    } finally {
      vi.useRealTimers();
    }
  });
});

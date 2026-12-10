import { describe, expect, it } from 'vitest';
import { downloadSetup, fetchDownloads, fetchLicense, fetchPayments, SETUP_FALLBACK_FILENAME } from './account';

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

describe.each([
  ['fetchDownloads', fetchDownloads, '/me/downloads'],
  ['fetchPayments', fetchPayments, '/me/payments'],
] as const)('%s', (_n, fn, path) => {
  it('returns items, sends Bearer to the right path', async () => {
    let url = '';
    let auth = '';
    const f = (async (u: string, init?: RequestInit) => {
      url = u;
      auth = (init?.headers as Record<string, string>).authorization ?? '';
      return json({ items: [{ id: 'KN-1' }] });
    }) as unknown as typeof fetch;
    expect(await fn('tok', f)).toEqual([{ id: 'KN-1' }]);
    expect(url.endsWith(path)).toBe(true);
    expect(auth).toBe('Bearer tok');
  });

  it('empty list stays empty', async () => {
    expect(await fn('t', mock(json({ items: [] })))).toEqual([]);
  });

  it('401 unauthorized; 404/503/network/bad body unavailable (null)', async () => {
    expect(await fn('t', mock(json({}, 401)))).toBe('unauthorized');
    expect(await fn('t', mock(json({}, 404)))).toBeNull();
    expect(await fn('t', mock(json({}, 503)))).toBeNull();
    expect(await fn('t', mock(new Error('offline')))).toBeNull();
    expect(await fn('t', mock(json({ nope: 1 })))).toBeNull();
  });
});

describe('fetchLicense', () => {
  const lic = { active: true, kind: 'lifetime', planId: 'vitalicio', currentPeriodEnd: null, cancelAtPeriodEnd: false, licensee: 'a@b.c', latestCopy: null, downloadsLast24h: 0, downloadsPerDay: 5 };
  it('returns the license', async () => {
    expect(await fetchLicense('t', mock(json(lic)))).toEqual(lic);
  });
  it('401 unauthorized; 404/503/network/bad body null', async () => {
    expect(await fetchLicense('t', mock(json({}, 401)))).toBe('unauthorized');
    expect(await fetchLicense('t', mock(json({}, 404)))).toBeNull();
    expect(await fetchLicense('t', mock(json({}, 503)))).toBeNull();
    expect(await fetchLicense('t', mock(new Error('x')))).toBeNull();
    expect(await fetchLicense('t', mock(json({ foo: 1 })))).toBeNull();
  });
});

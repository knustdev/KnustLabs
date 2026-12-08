import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { parseServerEnv } from '@knust/validation';
import { buildApp } from './app.js';
import { createMemoryStore } from './billing/store.js';
import { buildZip, newCopyId, personalize, type TemplateFile, type TemplateSource } from './setup-copy.js';

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const files: TemplateFile[] = [
  { path: 'LICENCA.md', data: b64('# Licença\nLicenciado para: Knust (titular)\nID da cópia: titular\nEmitida em: x\n') },
  { path: 'nucleo/regras.md', data: b64('# Regras\ntexto\n') },
  { path: 'instalar.mjs', data: b64('console.log(1)\n') },
  { path: 'cfg.json', data: b64('{"a":1}') },
];

function unzip(buf: Buffer): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  const end = buf.length - 22;
  const count = buf.readUInt16LE(end + 10);
  let p = buf.readUInt32LE(end + 16);
  p = buf.readUInt32LE(end + 12) ? buf.length - 22 - buf.readUInt32LE(end + 12) : p;
  for (let i = 0; i < count; i++) {
    const csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28);
    const off = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nlen).toString('utf8');
    const lnlen = buf.readUInt16LE(off + 26);
    const start = off + 30 + lnlen;
    out.set(name, inflateRawSync(buf.subarray(start, start + csize)));
    p += 46 + nlen;
  }
  return out;
}

describe('setup copy', () => {
  it('marks every text file and the license, leaves other files intact', () => {
    const out = personalize(files, { id: 'KN-ABCDEF0123', licensee: 'ana@example.com', date: '2026-12-08' });
    const by = new Map(out.map((f) => [f.path, f.data.toString('utf8')]));
    expect(by.get('LICENCA.md')).toContain('Licenciado para: ana@example.com');
    expect(by.get('LICENCA.md')).toContain('ID da cópia: KN-ABCDEF0123');
    expect(by.get('nucleo/regras.md')).toMatch(/\u2063[\u200b\u200c]+\u2063/);
    expect(by.get('instalar.mjs')).toContain('// knust-copia: KN-ABCDEF0123 | licenciado: ana@example.com');
    expect(by.get('cfg.json')).toBe('{"a":1}');
    expect(JSON.parse(by.get('.copia.json')!).id).toBe('KN-ABCDEF0123');
  });

  it('zip round-trips names (utf-8) and content', () => {
    const zip = buildZip([{ path: 'dir/ação.md', data: Buffer.from('olá') }, { path: 'b.txt', data: Buffer.from('x'.repeat(5000)) }]);
    const m = unzip(zip);
    expect(m.get('dir/ação.md')?.toString()).toBe('olá');
    expect(m.get('b.txt')?.length).toBe(5000);
  });

  it('copy ids look like KN- + 10 hex', () => expect(newCopyId()).toMatch(/^KN-[0-9A-F]{10}$/));
});

describe('GET /me/download', () => {
  const env = parseServerEnv({ NODE_ENV: 'test' });
  const auth = async (t: string) => (t === 'tok' ? { email: 'ana@example.com' } : null);
  const template = async () => ({ files });
  const setup = async (tpl: TemplateSource | undefined = template) => {
    const store = createMemoryStore();
    const app = await buildApp(env, { store, auth, template: tpl });
    return { app, store };
  };
  const get = (app: Awaited<ReturnType<typeof buildApp>>, token?: string) =>
    app.inject({ url: '/me/download', headers: token ? { authorization: `Bearer ${token}` } : {} });
  const pay = (store: ReturnType<typeof createMemoryStore>) =>
    store.upsertPurchase({ stripeCheckoutSessionId: 'cs_1', email: 'ana@example.com', planId: 'vitalicio', paymentStatus: 'paid', stripePaymentIntentId: 'pi_1' });

  it('401 without login, 403 without access', async () => {
    const { app } = await setup();
    expect((await get(app)).statusCode).toBe(401);
    expect((await get(app, 'tok')).statusCode).toBe(403);
  });

  it('503 when the template is not published', async () => {
    const { app, store } = await setup(async () => null);
    await pay(store);
    expect((await get(app, 'tok')).statusCode).toBe(503);
  });

  it('paid buyer gets a personalized zip and the copy is recorded', async () => {
    const { app, store } = await setup();
    await pay(store);
    const res = await get(app, 'tok');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('application/zip');
    const m = unzip(res.rawPayload);
    expect(m.get('LICENCA.md')?.toString()).toContain('ana@example.com');
    expect(store.copies).toHaveLength(1);
    expect(res.headers['content-disposition']).toContain(store.copies[0]!.id);
  });

  it('limits copies per day', async () => {
    const { app, store } = await setup();
    await pay(store);
    for (let i = 0; i < 5; i++) expect((await get(app, 'tok')).statusCode).toBe(200);
    expect((await get(app, 'tok')).statusCode).toBe(429);
  });
});

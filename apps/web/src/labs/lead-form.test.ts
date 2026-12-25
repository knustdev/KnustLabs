import { describe, expect, it, vi } from 'vitest';
import { LEAD_SERVICES, leadRequestSchema } from '@knust/validation/leads';
import { CONTACT_PAGE, DETAIL_FIELDS } from '../content/labs';
import { createKeyTracker, initialValues, submitLead, validateLead, type LeadFormValues } from './lead-form';

const filled = (over: Partial<LeadFormValues> = {}): LeadFormValues => ({
  ...initialValues(''),
  name: 'Maria Souza',
  email: 'Maria@Example.com',
  service: 'agentes-de-ia',
  problem: 'Preciso automatizar o atendimento.',
  consent: true,
  ...over,
});
const ok = (values: LeadFormValues) => {
  const r = validateLead(values);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.payload;
};
const reply = (status: number, body: unknown = {}) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe('initialValues', () => {
  it('preselects a valid ?servico and records it in the source', () => {
    const values = initialValues('?servico=agentes-de-ia');
    expect(values.service).toBe('agentes-de-ia');
    expect(ok(filled({ querySlug: values.querySlug })).source).toEqual({ servico: 'agentes-de-ia', path: 'contato' });
  });

  it('ignores an invalid slug', () => {
    for (const q of ['?servico=nao-existe', '?servico=<x>', '?servico=', '']) {
      expect(initialValues(q)).toMatchObject({ service: '', querySlug: '' });
    }
  });
});

describe('validateLead', () => {
  it('builds a payload accepted by the shared schema, omitting empty optionals', () => {
    const payload = ok(filled());
    expect(leadRequestSchema.safeParse(payload).success).toBe(true);
    expect(JSON.parse(JSON.stringify(payload))).toEqual({
      name: 'Maria Souza',
      email: 'maria@example.com',
      service: 'agentes-de-ia',
      problem: 'Preciso automatizar o atendimento.',
      consent: true,
      source: { path: 'contato' },
    });
  });

  it('sends only the details of the chosen service', () => {
    const details = { channel: 'whatsapp', dataSources: 'ERP', volume: 'alto' };
    expect(ok(filled({ details })).details).toEqual({ channel: 'whatsapp', dataSources: 'ERP' });
    expect(ok(filled({ service: 'outro', details })).details).toBeUndefined();
  });

  it('has detail fields that the schema accepts, for every service', () => {
    for (const service of LEAD_SERVICES) {
      const details = Object.fromEntries(DETAIL_FIELDS[service].map((f) => [f.name, f.options?.[0]?.value ?? 'texto']));
      expect(ok(filled({ service, details })).details ?? {}, service).toEqual(details);
    }
  });

  it('maps each invalid field to its message, in form order', () => {
    const r = validateLead(initialValues(''));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.errors)).toEqual(['name', 'email', 'service', 'problem', 'consent']);
    expect(r.errors.consent).toBe(CONTACT_PAGE.fieldErrors.consent);
  });

  it('keeps the honeypot value so the API can drop it', () => {
    expect(ok(filled({ website: 'spam' })).website).toBe('spam');
  });
});

describe('createKeyTracker', () => {
  it('reuses the key for identical content and renews it when the content changes', () => {
    let n = 0;
    const keyFor = createKeyTracker(() => `k${++n}`);
    expect(keyFor(ok(filled()))).toBe('k1');
    expect(keyFor(ok(filled({ name: '  Maria   Souza ' })))).toBe('k1');
    expect(keyFor(ok(filled({ problem: 'Outro problema bem diferente.' })))).toBe('k2');
    expect(keyFor(ok(filled()))).toBe('k3');
  });
});

describe('submitLead', () => {
  const payload = ok(filled());

  it('posts JSON to /leads and returns the protocol id', async () => {
    const fetchFn = reply(201, { id: 'KL-20261222-7K3M', status: 'received' });
    expect(await submitLead(payload, fetchFn)).toEqual({ kind: 'ok', id: 'KL-20261222-7K3M' });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/leads');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'content-type': 'application/json' });
    expect(JSON.parse(init.body as string)).toEqual(JSON.parse(JSON.stringify(payload)));
  });

  it('maps 400 field names to form fields', async () => {
    const r = await submitLead(payload, reply(400, { error: { fields: ['email', 'details.channel', 'unknown_field'] } }));
    expect(r).toEqual({ kind: 'validation', fields: ['email', 'details.channel'] });
  });

  it.each([
    [429, 'rate'],
    [503, 'unavailable'],
    [500, 'server'],
    [413, 'server'],
  ])('maps %i to %s', async (status, kind) => {
    expect(await submitLead(payload, reply(status))).toEqual({ kind });
  });

  it('treats a 201 without a valid id as a server error', async () => {
    expect(await submitLead(payload, reply(201, { id: '<b>' }))).toEqual({ kind: 'server' });
  });

  it('reports a network failure', async () => {
    const fetchFn = vi.fn(async () => {
      throw new TypeError('offline');
    });
    expect(await submitLead(payload, fetchFn)).toEqual({ kind: 'network' });
  });
});

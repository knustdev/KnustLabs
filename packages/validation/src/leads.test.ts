import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { LEAD_CONSENT_VERSION, LEAD_PUBLIC_ID_RE, LEAD_SERVICES, leadInvalidFields, leadRequestSchema } from './leads.js';

const valid = (over: Record<string, unknown> = {}) => ({
  name: 'Maria Souza',
  email: 'maria@example.com',
  service: 'automatizacao-de-processos',
  problem: 'Preciso automatizar o envio de relatorios semanais.',
  consent: true,
  ...over,
});
const parse = (v: unknown) => leadRequestSchema.safeParse(v);

describe('leadRequestSchema', () => {
  it.each(LEAD_SERVICES)('accepts the minimal payload for %s', (service) => {
    expect(parse(valid({ service })).success).toBe(true);
  });

  it('accepts the full payload with details of the same service', () => {
    const r = parse(
      valid({
        company: 'Acme',
        segment: 'Varejo',
        systems: 'ERP, planilhas',
        deadline: '30 dias',
        budget: 'a definir',
        extra: 'Obrigado',
        details: { currentTools: 'Excel', volume: 'alto', frequency: 'semanal' },
        source: { servico: 'automacao', origem: 'home', path: 'contato' },
        idempotencyKey: '3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f',
        website: '',
      }),
    );
    expect(r.success).toBe(true);
  });

  it('rejects details of another service', () => {
    const r = parse(valid({ service: 'agentes-de-ia', details: { volume: 'alto' } }));
    expect(r.success).toBe(false);
    expect(parse(valid({ service: 'outro', details: { volume: 'alto' } })).success).toBe(false);
  });

  it('rejects unknown keys at the top level, in details and in source', () => {
    expect(parse(valid({ admin: true })).success).toBe(false);
    expect(parse(valid({ details: { volume: 'alto', x: 1 } })).success).toBe(false);
    expect(parse(valid({ source: { servico: 'a', x: 'b' } })).success).toBe(false);
  });

  it('rejects an unknown service and invalid detail enum', () => {
    expect(parse(valid({ service: 'hackear' })).success).toBe(false);
    expect(parse(valid({ details: { volume: 'enorme' } })).success).toBe(false);
  });

  it('enforces length limits at both ends', () => {
    expect(parse(valid({ name: 'A' })).success).toBe(false);
    expect(parse(valid({ name: 'A'.repeat(121) })).success).toBe(false);
    expect(parse(valid({ name: 'A'.repeat(120) })).success).toBe(true);
    expect(parse(valid({ problem: 'curto' })).success).toBe(false);
    expect(parse(valid({ problem: 'p'.repeat(2001) })).success).toBe(false);
    expect(parse(valid({ problem: 'p'.repeat(2000) })).success).toBe(true);
    expect(parse(valid({ company: 'c'.repeat(121) })).success).toBe(false);
    expect(parse(valid({ segment: 's'.repeat(81) })).success).toBe(false);
    expect(parse(valid({ systems: 's'.repeat(501) })).success).toBe(false);
    expect(parse(valid({ deadline: 'd'.repeat(81) })).success).toBe(false);
    expect(parse(valid({ budget: 'b'.repeat(81) })).success).toBe(false);
    expect(parse(valid({ extra: 'e'.repeat(2001) })).success).toBe(false);
    expect(parse(valid({ details: { currentTools: 'x'.repeat(301) } })).success).toBe(false);
  });

  it('rejects invalid e-mail and e-mail over 254 chars', () => {
    expect(parse(valid({ email: 'nao-e-email' })).success).toBe(false);
    expect(parse(valid({ email: `${'a'.repeat(250)}@x.com` })).success).toBe(false);
  });

  it('requires consent to be exactly true', () => {
    const without: Record<string, unknown> = valid();
    delete without.consent;
    expect(parse(without).success).toBe(false);
    expect(parse(valid({ consent: false })).success).toBe(false);
    expect(parse(valid({ consent: 'true' })).success).toBe(false);
  });

  it('normalizes whitespace, control chars and e-mail case', () => {
    const r = parse(
      valid({ name: '  Maria \t  Souza\u0000 ', email: ' Maria@Example.COM ', problem: 'linha um   \r\n\r\n\r\n\r\nlinha\u0007 dois\ttres' }),
    );
    expect(r.success && r.data.name).toBe('Maria Souza');
    expect(r.success && r.data.email).toBe('maria@example.com');
    expect(r.success && r.data.problem).toBe('linha um\n\nlinha dois tres');
  });

  it('turns empty optional strings into undefined', () => {
    const r = parse(valid({ company: '   ', extra: '' }));
    expect(r.success && r.data.company).toBeUndefined();
    expect(r.success && r.data.extra).toBeUndefined();
  });

  it('keeps HTML as plain text', () => {
    const r = parse(valid({ name: 'Ana <b>x</b>', problem: '<script>alert(1)</script> preciso de ajuda' }));
    expect(r.success && r.data.name).toBe('Ana <b>x</b>');
    expect(r.success && r.data.problem).toBe('<script>alert(1)</script> preciso de ajuda');
  });

  it('restricts source values to ^[a-z0-9-]*$ and 64 chars', () => {
    expect(parse(valid({ source: { servico: 'Auto_Mac' } })).success).toBe(false);
    expect(parse(valid({ source: { path: '/home' } })).success).toBe(false);
    expect(parse(valid({ source: { origem: 'a'.repeat(65) } })).success).toBe(false);
    expect(parse(valid({ source: { origem: 'a'.repeat(64) } })).success).toBe(true);
  });

  it('rejects non-uuid idempotency keys', () => {
    expect(parse(valid({ idempotencyKey: 'abc' })).success).toBe(false);
  });
});

describe('leadInvalidFields', () => {
  it('lists field names only, never values or user key names', () => {
    const r = parse(valid({ name: 'A', consent: false, 'x<script>': 'segredo-valor', details: { volume: 'zzz' } }));
    expect(r.success).toBe(false);
    if (r.success) return;
    const fields = leadInvalidFields(r.error);
    expect(fields).toEqual(expect.arrayContaining(['name', 'consent', 'details.volume', 'unknown_field']));
    expect(JSON.stringify(fields)).not.toContain('script');
    expect(JSON.stringify(fields)).not.toContain('segredo');
  });
});

describe('LEAD_PUBLIC_ID_RE', () => {
  it('matches the KL-YYYYMMDD-XXXX format', () => {
    expect(LEAD_PUBLIC_ID_RE.test('KL-20261222-7K3M')).toBe(true);
    expect(LEAD_PUBLIC_ID_RE.test('KL-20261222-ILOU')).toBe(false);
    expect(LEAD_PUBLIC_ID_RE.test('KL-2026122-7K3M')).toBe(false);
  });
});

describe('code point counting', () => {
  it('counts an emoji as one character, like Postgres char_length', () => {
    expect(parse(valid({ name: '😀a' })).success).toBe(true);
    expect(parse(valid({ name: '😀' })).success).toBe(false);
    expect(parse(valid({ name: '😀'.repeat(120) })).success).toBe(true);
    expect(parse(valid({ name: '😀'.repeat(121) })).success).toBe(false);
    expect(parse(valid({ problem: '😀'.repeat(10) })).success).toBe(true);
    expect(parse(valid({ problem: '😀'.repeat(9) })).success).toBe(false);
    expect(parse(valid({ problem: '😀'.repeat(2000) })).success).toBe(true);
    expect(parse(valid({ problem: '😀'.repeat(2001) })).success).toBe(false);
  });
});

describe('subpath export', () => {
  it('leads.ts imports only zod and is exported as ./leads', () => {
    const src = readFileSync(new URL('./leads.ts', import.meta.url), 'utf8');
    const specifiers = [...src.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]);
    expect(specifiers).toEqual(['zod']);
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    expect(pkg.exports).toEqual({ '.': './src/index.ts', './leads': './src/leads.ts' });
    expect(LEAD_CONSENT_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

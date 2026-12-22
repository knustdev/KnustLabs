import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DIFFERENTIALS, FLOW_SECTION, FLOW_STEPS, LABS_CTA, LABS_FAQ, LABS_NAV, LABS_SECTION_IDS, LEGACY_SETUP_HASHES, PROBLEMS, PROCESS, PROCESS_SECTION, PROJECT_STATUSES, PROJECTS,
  SERVICES, legacySetupTarget,
} from './labs';

const KEBAB = /^[a-z]+(-[a-z]+)*$/;
const unique = (xs: readonly string[]) => new Set(xs).size === xs.length;
/** Keys that hold identifiers or routes, not marketing text. */
const NON_TEXT = new Set(['slug', 'id', 'to', 'link', 'status']);

function texts(value: unknown, key = ''): string[] {
  if (typeof value === 'string') return NON_TEXT.has(key) ? [] : [value];
  if (Array.isArray(value)) return value.flatMap((v) => texts(v, key));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => texts(v, k));
  return [];
}

describe('labs content', () => {
  it('has the five service categories with unique kebab-case slugs', () => {
    expect(SERVICES.map((s) => s.slug)).toEqual([
      'automatizacao-de-processos', 'agentes-de-ia', 'desenvolvimento-de-software', 'desenvolvimento-web', 'integracoes-e-apis',
    ]);
    for (const s of SERVICES) {
      expect(s.slug).toMatch(KEBAB);
      expect(s.examples.length).toBeGreaterThan(0);
      expect(s.deliverables.length).toBeGreaterThan(0);
    }
  });

  it('keeps slugs and ids unique and kebab-case', () => {
    for (const list of [SERVICES, PROJECTS, PROBLEMS, DIFFERENTIALS]) {
      expect(unique(list.map((i) => i.slug))).toBe(true);
      for (const i of list) expect(i.slug).toMatch(KEBAB);
    }
    expect(unique(LABS_FAQ.map((f) => f.id))).toBe(true);
    for (const f of LABS_FAQ) expect(f.id).toMatch(KEBAB);
  });

  it('has the agreed counts', () => {
    expect(PROBLEMS).toHaveLength(7);
    expect(FLOW_STEPS).toHaveLength(6);
    expect(PROCESS.map((p) => p.order)).toEqual([1, 2, 3, 4, 5]);
    expect(DIFFERENTIALS).toHaveLength(7);
    expect(LABS_FAQ).toHaveLength(7);
  });

  it('uses only known project statuses and lists Knust AI Setup as own product', () => {
    for (const p of PROJECTS) expect(PROJECT_STATUSES).toContain(p.status);
    const setup = PROJECTS.find((p) => p.slug === 'knust-ai-setup');
    expect(setup).toMatchObject({ status: 'produto-proprio', link: '/setup' });
  });

  it('never claims delivery to clients for placeholder projects', () => {
    for (const p of PROJECTS.filter((x) => x.slug !== 'knust-ai-setup')) expect(p.status).not.toBe('entregue');
  });

  it('has no digit, percent, star or curly quote in marketing text', () => {
    const all = texts({ LABS_NAV, LABS_CTA, SERVICES, PROJECTS, PROBLEMS, PROCESS, DIFFERENTIALS, LABS_FAQ, FLOW_SECTION, FLOW_STEPS, PROCESS_SECTION });
    expect(all.length).toBeGreaterThan(50);
    for (const t of all) {
      expect(t.trim(), t).not.toBe('');
      expect(t, t).not.toMatch(/[\d%★☆]|[“”‘’]/);
    }
  });

  it('does not let home section ids collide with legacy Setup hashes', () => {
    for (const id of LABS_SECTION_IDS) expect(LEGACY_SETUP_HASHES as readonly string[]).not.toContain(id);
  });

  it('maps legacy hashes to /setup and ignores Labs hashes', () => {
    expect(legacySetupTarget('#planos')).toBe('/setup#planos');
    expect(legacySetupTarget('#faq')).toBe('/setup#faq');
    expect(legacySetupTarget('#servicos')).toBeNull();
    expect(legacySetupTarget('')).toBeNull();
  });

  it('points nav hrefs to existing routes and home sections', () => {
    const main = readFileSync(new URL('../main.tsx', import.meta.url), 'utf8');
    const routes = new Set([...main.matchAll(/path:\s*'([^']+)'/g)].map((m) => m[1]));
    // /contato is built in a later slice (Fatia 3); until then it falls to NotFound.
    const planned = new Set(['/contato']);
    for (const item of [...LABS_NAV, LABS_CTA]) {
      const [path, hash] = item.to.split('#') as [string, string | undefined];
      expect(routes.has(path) || planned.has(path), item.to).toBe(true);
      if (hash) expect(LABS_SECTION_IDS as readonly string[], item.to).toContain(hash);
    }
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  AGENT_SCREEN, DIFFERENTIALS, FLOW_SECTION, LABS_CHAPTERS, FLOW_STEPS, LABS_CTA, LABS_FAQ, LABS_NAV, LABS_OPENING, LABS_SECTION_IDS, LEGACY_SETUP_HASHES, PROBLEMS, PROCESS, PROCESS_SECTION, PROJECT_STATUSES, PROJECTS,
  SERVICES, PROJECT_PAGE, PROJECT_STATE_TEXT, PROJECT_STATUS_LABELS, PROJECTS_SECTION, SERVICE_PAGE, SERVICES_SECTION,
  contactHref, findProject, findService, legacySetupTarget, serviceForProject,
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

  it('has three story chapters with unique slugs and kebab-case ids', () => {
    expect(LABS_CHAPTERS.map((c) => c.slug)).toEqual(['problema', 'automacao', 'resultado']);
    expect(unique(LABS_CHAPTERS.map((c) => c.slug))).toBe(true);
    for (const c of LABS_CHAPTERS) expect(c.slug).toMatch(KEBAB);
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
    const all = texts({ AGENT_SCREEN, LABS_NAV, LABS_CTA, LABS_OPENING, LABS_CHAPTERS, SERVICES, PROJECTS, PROBLEMS, PROCESS, DIFFERENTIALS, LABS_FAQ, FLOW_SECTION, FLOW_STEPS, PROCESS_SECTION, SERVICES_SECTION, PROJECTS_SECTION, SERVICE_PAGE, PROJECT_PAGE, PROJECT_STATUS_LABELS, PROJECT_STATE_TEXT });
    expect(all.length).toBeGreaterThan(50);
    for (const t of all) {
      expect(t.trim(), t).not.toBe('');
      expect(t, t).not.toMatch(/[\d%★☆]|[“”‘’]/);
    }
  });

  it('has a label and a state text for every project status', () => {
    for (const st of PROJECT_STATUSES) {
      expect(PROJECT_STATUS_LABELS[st].length).toBeGreaterThan(0);
      expect(PROJECT_STATE_TEXT[st].length).toBeGreaterThan(0);
    }
    expect(Object.keys(PROJECT_STATUS_LABELS)).toHaveLength(5);
    expect(Object.values(PROJECT_STATUS_LABELS)).toEqual(['Projeto entregue', 'Produto próprio', 'Projeto interno', 'Demonstração', 'Em desenvolvimento']);
  });

  it('looks up services and projects by slug and returns undefined for unknown ones', () => {
    expect(findService('agentes-de-ia')?.title).toBe('Agentes de IA');
    expect(findService('nao-existe')).toBeUndefined();
    expect(findService(undefined)).toBeUndefined();
    expect(findService('constructor')).toBeUndefined();
    expect(findProject('notascan')?.name).toBe('NotaScan');
    expect(findProject('nao-existe')).toBeUndefined();
  });

  it('links every project to a service and builds the contact href', () => {
    for (const p of PROJECTS) expect(serviceForProject(p), p.slug).toBeDefined();
    expect(contactHref('agentes-de-ia')).toBe('/contato?servico=agentes-de-ia');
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
    for (const item of [...LABS_NAV, LABS_CTA]) {
      const [path, hash] = item.to.split('#') as [string, string | undefined];
      expect(routes.has(path), item.to).toBe(true);
      if (hash) expect(LABS_SECTION_IDS as readonly string[], item.to).toContain(hash);
    }
  });
});

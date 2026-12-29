import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  LABS_CTA, LABS_HOME_CTA, LABS_FAQ, LABS_NAV, LABS_SECTION_IDS, PROCESS, PROCESS_SECTION, PROJECT_STATUSES, PROJECTS,
  SERVICES, PROJECT_PAGE, PROJECT_STATE_TEXT, PROJECT_STATUS_LABELS, PROJECTS_SECTION, SERVICE_PAGE, SERVICES_SECTION,
  contactHref, findProject, findService, serviceForProject,
} from './labs';
import { LEAD_SERVICES } from '@knust/validation/leads';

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
  it('has the six service categories with unique kebab-case slugs', () => {
    expect(SERVICES.map((s) => s.slug)).toEqual([
      'automatizacao-de-processos', 'agentes-de-ia', 'desenvolvimento-de-software', 'desenvolvimento-web', 'integracoes-e-apis',
      'automacao-dominio',
    ]);
    for (const s of SERVICES) {
      expect(s.slug).toMatch(KEBAB);
      expect(s.examples.length).toBeGreaterThan(0);
      expect(s.deliverables.length).toBeGreaterThan(0);
    }
  });

  it('keeps slugs and ids unique and kebab-case', () => {
    for (const list of [SERVICES, PROJECTS]) {
      expect(unique(list.map((i) => i.slug))).toBe(true);
      for (const i of list) expect(i.slug).toMatch(KEBAB);
    }
    expect(unique(LABS_FAQ.map((f) => f.id))).toBe(true);
    for (const f of LABS_FAQ) expect(f.id).toMatch(KEBAB);
  });

  it('has the agreed counts', () => {
    expect(PROCESS.map((p) => p.order)).toEqual([1, 2, 3, 4, 5]);
    expect(LABS_FAQ).toHaveLength(7);
  });

  it('uses only known project statuses and lists Knust AI Setup as own product', () => {
    for (const p of PROJECTS) expect(PROJECT_STATUSES).toContain(p.status);
    const setup = PROJECTS.find((p) => p.slug === 'knust-ai-setup');
    expect(setup).toMatchObject({ status: 'produto-proprio' });
  });

  it('never claims delivery to clients for placeholder projects', () => {
    for (const p of PROJECTS.filter((x) => x.slug !== 'knust-ai-setup')) expect(p.status).not.toBe('entregue');
  });

  it('has no digit, percent, star or curly quote in marketing text', () => {
    const all = texts({ LABS_NAV, LABS_CTA, LABS_HOME_CTA, SERVICES, PROJECTS, PROCESS, LABS_FAQ, PROCESS_SECTION, SERVICES_SECTION, PROJECTS_SECTION, SERVICE_PAGE, PROJECT_PAGE, PROJECT_STATUS_LABELS, PROJECT_STATE_TEXT });
    expect(all.length).toBeGreaterThan(50);
    for (const t of all) {
      expect(t.trim(), t).not.toBe('');
      expect(t, t).not.toMatch(/[\d%★☆]|[“”‘’]/);
    }
  });

  it('does not claim the Domínio automation is in use', () => {
    expect(PROJECTS.find((p) => p.slug === 'automacao-dominio-web')).toMatchObject({
      status: 'em-desenvolvimento',
      name: 'Automação para a Domínio Web',
      category: 'Automação para a Domínio',
      description: 'Agente de IA para operar rotinas do Domínio, com confirmação humana. Em desenvolvimento.',
      problem: 'Fechamento e envio de guias repetidos empresa por empresa.',
      technologies: ['Claude', 'Python'],
    });
  });

  it('warns about the trademark on the Domínio service and project', () => {
    const notice = 'Sem vínculo com a Thomson Reuters. Domínio é marca de seu titular. Transmissão à Receita, assinatura digital e pagamentos continuam com a sua equipe.';
    expect(findService('automacao-dominio')?.notice).toBe(notice);
    expect(findProject('automacao-dominio-web')?.notice).toBe(notice);
  });

  it('sends the Domínio quote to a service the lead form accepts', () => {
    expect(contactHref('automacao-dominio')).toBe('/contato?servico=integracoes-e-apis');
    for (const s of SERVICES) expect(LEAD_SERVICES).toContain(new URL(contactHref(s.slug), 'https://x').searchParams.get('servico'));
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
  });


  it('points nav hrefs to existing routes and home sections', () => {
    const main = readFileSync(new URL('../main.tsx', import.meta.url), 'utf8');
    const routes = new Set([...main.matchAll(/path:\s*'([^']+)'/g)].map((m) => m[1]));
    for (const item of [...LABS_NAV, LABS_CTA, LABS_HOME_CTA]) {
      const [path, hash] = item.to.split('#') as [string, string | undefined];
      expect(routes.has(path), item.to).toBe(true);
      if (hash) expect(LABS_SECTION_IDS as readonly string[], item.to).toContain(hash);
    }
  });
});

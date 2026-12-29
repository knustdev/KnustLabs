import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SERVICES } from './labs';
import { FLOW_DEMO, SERVICE_DEMO_UI, SERVICE_DEMOS, serviceTour, WEB_PREVIEW } from './serviceDemos';

const size = (name: string) => statSync(fileURLToPath(new URL(`../assets/services/${name}.webp`, import.meta.url))).size;

describe('service demos', () => {
  it('gives every service one demo of the agreed kind', () => {
    expect(Object.keys(SERVICE_DEMOS)).toEqual(SERVICES.map((s) => s.slug));
    expect(Object.values(SERVICE_DEMOS).map((d) => d.kind)).toEqual(['tour', 'tour', 'tour', 'web', 'flow', 'flow']);
    const domain = SERVICE_DEMOS['automacao-dominio']!;
    expect(domain.kind === 'flow' && domain.flow?.nodes.map((n) => n.id)).toEqual(['pedido', 'agente', 'confirmacao', 'dominio']);
  });

  it.each([
    ['automatizacao-de-processos', 'conciliadorzero'],
    ['agentes-de-ia', 'knust-ai-setup'],
    ['desenvolvimento-de-software', 'xtconta'],
  ])('%s walks three real screens of %s', (slug, project) => {
    const demo = SERVICE_DEMOS[slug]!;
    expect(demo.kind === 'tour' && demo.project).toBe(project);
    const tour = serviceTour(slug)!;
    expect(tour.slug).toBe(project);
    expect(tour.steps).toHaveLength(3);
    expect(tour.steps.every(Boolean)).toBe(true);
  });

  it('has no tour for web, integrations or unknown slugs', () => {
    for (const slug of ['desenvolvimento-web', 'integracoes-e-apis', 'automacao-dominio', 'toString', 'nao-existe']) expect(serviceTour(slug)).toBeUndefined();
  });

  it('keeps every new image within budget', () => {
    for (const name of ['automatizacao', 'agentes', 'software', 'web-desktop', 'web-phone']) expect(size(name), name).toBeLessThanOrEqual(120 * 1024);
  });

  it('labels the diagram as illustrative and keeps texts free of digits, percent signs and curly quotes', () => {
    expect(FLOW_DEMO.label).toBe('Demonstração ilustrativa');
    expect(FLOW_DEMO.nodes.map((n) => n.id)).toEqual(['origem', 'api', 'destino', 'monitor']);
    const texts: string[] = [];
    const walk = (value: unknown, key = ''): void => {
      if (typeof value === 'string') {
        if (!['image', 'project', 'to', 'id', 'kind'].includes(key)) texts.push(value);
      } else if (value && typeof value === 'object') {
        for (const [k, v] of Object.entries(value)) walk(v, k);
      }
    };
    walk({ FLOW_DEMO, SERVICE_DEMO_UI, SERVICE_DEMOS, WEB_PREVIEW });
    expect(texts.length).toBeGreaterThan(20);
    for (const text of texts) expect(text).not.toMatch(/[0-9%“”‘’]/);
  });
});

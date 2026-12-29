import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PROJECT_STATUS_LABELS, PROJECTS, PROJECT_STATUSES, SERVICES, contactHref, serviceForProject } from '../content/labs';
import { LabsHome } from '../pages/LabsHome';
import { LabsProject } from '../pages/LabsProject';
import { LabsService } from '../pages/LabsService';

const render = (path: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<LabsHome />} />
        <Route path="/servicos/:slug" element={<LabsService />} />
        <Route path="/projetos/:slug" element={<LabsProject />} />
      </Routes>
    </MemoryRouter>,
  );
const h1Of = (html: string) => /<h1[^>]*>(.*?)<\/h1>/.exec(html)![1]!.replace(/<[^>]+>/g, '');
const decode = (s: string) => s.replace(/&amp;/g, '&');

describe('home catalog sections', () => {
  const home = render('/');

  it('renders the 6 service cards linking to their pages', () => {
    expect(home).toContain('O que fazemos, por tipo de problema.');
    expect(SERVICES).toHaveLength(6);
    for (const s of SERVICES) {
      expect(home).toContain(`href="/servicos/${s.slug}"`);
      expect(home).toContain(s.title);
    }
    expect(home.match(/>Ver detalhes</g)).toHaveLength(6);
  });

  it('renders the project cards with status badge, problem and link', () => {
    expect(home).toContain('Produtos e projetos.');
    expect(home.match(/class="lb-status"/g)).toHaveLength(PROJECTS.length);
    expect(home.match(/>Conhecer projeto</g)).toHaveLength(PROJECTS.length);
    for (const p of PROJECTS) {
      expect(home).toContain(`href="/projetos/${p.slug}"`);
      expect(home).toContain(PROJECT_STATUS_LABELS[p.status]);
      expect(home).toContain(p.problem);
    }
    expect(home).toContain('O selo diz se é produto próprio');
  });

  it('shows the projects as tabs with only the first screen in the DOM', () => {
    const tabs = home.match(/<button[^>]*role="tab"[^>]*>/g)!;
    expect(tabs).toHaveLength(PROJECTS.length);
    expect(tabs.filter((tab) => tab.includes('aria-selected="true"'))).toHaveLength(1);
    expect(tabs.filter((tab) => tab.includes('tabindex="-1"'))).toHaveLength(PROJECTS.length - 1);
    expect(home.match(/role="tabpanel"/g)).toHaveLength(PROJECTS.length);
    for (const p of PROJECTS) expect(home).toContain(`aria-controls="painel-${p.slug}"`);
    expect(home.match(/<img [^>]*showcase/g)).toHaveLength(1);
    expect(home).toContain('loading="lazy"');
    expect(home).not.toContain('fetchPriority="high"');
    expect(home.match(/class="lb-tour"/g)).toHaveLength(1);
    expect(home).not.toContain('class="lb-art"');
    expect(home).not.toContain('style=');
  });

  it('covers every status label', () => {
    expect(PROJECT_STATUSES.map((s) => PROJECT_STATUS_LABELS[s])).toEqual([
      'Projeto entregue', 'Produto próprio', 'Projeto interno', 'Demonstração', 'Em desenvolvimento',
    ]);
  });
});

describe('service visuals', () => {
  const home = render('/');

  it('shows a real screen crop or an interactive demo on each home band', () => {
    for (const name of ['automatizacao', 'agentes', 'software', 'web-desktop', 'web-phone']) expect(home).toMatch(new RegExp(`<img [^>]*${name}[^>]*loading="lazy"`));
    expect(home).toContain('Demonstração ilustrativa');
    for (const slug of ['conciliadorzero', 'knust-ai-setup', 'xtconta']) expect(home).toContain(`class="lb-band-source" href="/projetos/${slug}"`);
  });

  it.each([
    ['automatizacao-de-processos', 'conciliadorzero'],
    ['agentes-de-ia', 'knust-ai-setup'],
    ['desenvolvimento-de-software', 'xtconta'],
  ])('puts a three step tour of %s right after the hero', (slug, project) => {
    const html = render(`/servicos/${slug}`);
    expect(html.match(/class="lb-tour-step"/g)).toHaveLength(3);
    expect(html).toContain(`data-project="${project}"`);
    expect(html).toContain(`href="/projetos/${project}"`);
    // The first screen is preloaded by theme-init.js, so it is not lazy.
    expect(html).toContain('fetchPriority="high"');
    expect(html).not.toContain('loading="lazy"');
    expect(html.indexOf('class="lb-tour"')).toBeLessThan(html.indexOf('id="sv-problemas"'));
  });

  it.each([
    ['desenvolvimento-web', 'lb-web'],
    ['integracoes-e-apis', 'lb-diagram'],
    ['automacao-dominio', 'lb-diagram'],
  ])('puts the %s demo right after the hero', (slug, className) => {
    const html = render(`/servicos/${slug}`);
    expect(html).toContain(`class="${className}"`);
    expect(html.indexOf(`class="${className}"`)).toBeLessThan(html.indexOf('id="sv-problemas"'));
    expect(html).toContain('aria-pressed="true"');
  });
});

describe('/servicos/:slug', () => {
  it.each(SERVICES.map((s) => [s.slug, s] as const))('renders %s', (slug, s) => {
    const html = render(`/servicos/${slug}`);
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(h1Of(html)).toBe(s.title);
    expect(decode(html)).toContain(`href="${contactHref(slug)}"`);
    expect(html.includes('Sem vínculo com a Thomson Reuters')).toBe(slug === 'automacao-dominio');
    for (const t of [...s.problems, ...s.examples, ...s.deliverables]) expect(html).toContain(t);
    expect(html).toContain('Como trabalhamos');
    for (const o of SERVICES.filter((x) => x.slug !== slug)) expect(html).toContain(`href="/servicos/${o.slug}"`);
    expect(html).not.toContain(`href="/servicos/${slug}"`);
    expect(html).not.toContain('style=');
  });

  it('shows the friendly 404 for an unknown slug', () => {
    const html = render('/servicos/nao-existe');
    expect(h1Of(html)).toBe('Página não encontrada');
    expect(html).not.toContain('Solicitar proposta');
  });
});

describe('/projetos/:slug', () => {
  it.each(PROJECTS.map((p) => [p.slug, p] as const))('renders %s', (slug, p) => {
    const html = render(`/projetos/${slug}`);
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(h1Of(html)).toBe(p.name);
    expect(html).toContain(PROJECT_STATUS_LABELS[p.status]);
    expect(html).toContain('Conversar sobre um projeto parecido');
    expect(decode(html)).toContain(`href="${contactHref(serviceForProject(p)!.slug)}"`);
    expect(html.includes('Sem vínculo com a Thomson Reuters')).toBe(slug === 'automacao-dominio-web');
    for (const h of ['Problema', 'Solução', 'O que foi construído', 'Estado atual']) expect(html).toContain(`>${h}<`);
    expect(html).toContain(p.problem);
    expect(html).not.toContain('style=');
    // Technologies appear only when the content declares them.
    expect(html.includes('>Tecnologias<')).toBe(Boolean(p.technologies?.length));
  });

  it('shows the friendly 404 for an unknown slug', () => {
    const html = render('/projetos/nao-existe');
    expect(h1Of(html)).toBe('Página não encontrada');
    expect(html).not.toContain('Conversar sobre um projeto parecido');
  });
});

describe('home cards carry the cursor glow hook target', () => {
  it("marks every service card with data-glow and no inline style", () => {
    const html = render('/');
    const glowCount = (html.match(/data-glow="true"/g) ?? []).length;
    expect(glowCount).toBe(SERVICES.length);
    expect(html).not.toContain('style=');
  });
});

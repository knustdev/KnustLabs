import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DIFFERENTIALS, FLOW_STEPS, LABS_FAQ, LABS_SECTION_IDS, LEGACY_SETUP_HASHES, PROBLEMS, PROCESS } from '../content/labs';
import { LabsHome } from '../pages/LabsHome';
import { STORY_HERO } from '../content/labsHome';
import { LabsFooter } from './LabsFooter';

const html = renderToStaticMarkup(
  <MemoryRouter>
    <LabsHome />
  </MemoryRouter>,
);

describe('LabsHome markup', () => {
  it('has a single h1 with the headline', () => {
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    const h1 = /<h1[^>]*>(.*?)<\/h1>/.exec(html)![1]!.replace(/<[^>]+>/g, '');
    expect(h1).toBe(STORY_HERO.title);
  });

  it('renders the two CTAs with the right targets', () => {
    expect(html).toMatch(/<a href="#servicos"[^>]*>Ver serviços<\/a>/);
    expect(html).toMatch(/<a [^>]*href="\/contato"[^>]*>Pedir orçamento<\/a>/);
    expect(html).not.toContain('Falar do projeto');
  });

  it('renders the 7 problems with their solutions', () => {
    expect(PROBLEMS).toHaveLength(7);
    // Plain <h3> also used by the 7 differentials; the FAQ headings carry a class.
    expect(html.match(/<h3>/g)).toHaveLength(7 + DIFFERENTIALS.length);
    for (const p of PROBLEMS) {
      expect(html).toContain(p.problem);
      expect(html).toContain(p.solution);
    }
    expect(html).toContain('Onde a rotina trava.');
  });

  it('renders the automation demo with the fictional-data label and 6 steps', () => {
    expect(html).toContain('Demonstração ilustrativa: dados fictícios, não são resultados de clientes.');
    expect(html.match(/class="lb-flow-step"/g)).toHaveLength(FLOW_STEPS.length);
    expect(FLOW_STEPS).toHaveLength(6);
    expect(html).toContain('Um documento, do recebimento ao destino.');
    expect(html).toContain('aria-current="step"');
  });

  it('renders the 5 process steps, padded in the UI', () => {
    expect(html).toContain('Do diagnóstico à entrega.');
    expect(html.match(/class="lb-tl-item"/g)).toHaveLength(PROCESS.length);
    for (const p of PROCESS) {
      expect(html).toContain(p.title);
      expect(html).toContain(`>${String(p.order).padStart(2, '0')}<`);
    }
  });

  it('keeps section ids unique and clear of the legacy Setup hashes', () => {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(LEGACY_SETUP_HASHES as readonly string[]).not.toContain(id);
    for (const id of ['desafios', 'fluxo', 'servicos', 'projetos', 'processo']) expect(ids).toContain(id);
    expect(LABS_SECTION_IDS).toContain('desafios');
  });

  it('orders the sections and ids as designed', () => {
    const order = ['desafios', 'fluxo', 'servicos', 'projetos', 'processo', 'diferenciais', 'perguntas', 'comecar'];
    const pos = order.map((id) => html.indexOf(`<section id="${id}"`));
    expect(pos.every((p) => p > 0)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
    expect(LABS_SECTION_IDS).toEqual(expect.arrayContaining(order));
  });

  it('renders the 7 differentials with icons', () => {
    expect(html).toContain('O que vale em todo projeto.');
    expect(DIFFERENTIALS).toHaveLength(7);
    for (const d of DIFFERENTIALS) expect(html).toContain(d.title);
  });

  it('renders the 7 FAQ questions as accessible accordion buttons, closed by default', () => {
    expect(LABS_FAQ).toHaveLength(7);
    const buttons = html.match(/<button[^>]*aria-expanded="false"[^>]*aria-controls="[^"]+"/g) ?? [];
    expect(buttons).toHaveLength(7);
    expect(html).not.toContain('aria-expanded="true"');
    for (const f of LABS_FAQ) expect(html).toContain(f.question);
  });

  it('renders the final CTA to /contato with the exact headline', () => {
    expect(html).toContain('Qual rotina você quer resolver?');
    expect(html).toMatch(/<a [^>]*href="\/contato"[^>]*>Começar um projeto<\/a>/);
  });

  it('keeps the default document title and metadata about Knust Labs', () => {
    const index = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    expect(index).toContain('<title>Knust Labs | Software, IA e automação sob medida</title>');
    expect(index).toMatch(/<meta\s+name="description"\s+content="[^"]*Knust Labs/);
    expect(index).toContain('<meta name="theme-color" content="#080708" />');
    expect(/<title>[^<]*Knust AI Setup/.test(index)).toBe(false);
    expect(index).toMatch(/<noscript>.*href="\/contato".*href="\/setup"/);
  });

  it('uses no inline style (CSP) and reserves a decorative notebook box, with no canvas or image before loading', () => {
    expect(html).not.toContain('style=');
    expect(html).toContain('class="lb-nb-stage" aria-hidden="true"');
    expect(html).toContain('<svg');
    expect(html).not.toContain('lb-float');
    expect(html).not.toContain('lp-globe');
    expect(html).not.toContain('<canvas');
    expect(html).not.toContain('notebook-still');
  });

  it('scopes the light home theme with class lb-home and drops the shader backdrop', () => {
    expect(html).toContain('class="lb-home"');
    expect(html).not.toContain('lb-backdrop');
  });

  it('keeps one notebook beside the story, with five scenes and three illustrative notes', () => {
    expect(html.match(/class="lb-nb-stage"/g)).toHaveLength(1);
    expect(html.match(/data-scene="/g)).toHaveLength(5);
    expect(html.match(/Exemplo ilustrativo/g)).toHaveLength(3);
  });

  it('credits the 3D model author and licence in the footer', () => {
    const footer = renderToStaticMarkup(
      <MemoryRouter>
        <LabsFooter />
      </MemoryRouter>,
    );
    expect(footer).toContain('timblewee');
    expect(footer).toContain('href="https://sketchfab.com/3d-models/macbook-pro-13-inch-2020-efab224280fd4c3993c808107f7c0b38"');
    expect(footer).toContain('href="https://creativecommons.org/licenses/by/4.0/"');
    expect(footer).toContain('modificado');
  });
});

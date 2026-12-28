import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { LABS_FAQ, LABS_SECTION_IDS, LEGACY_SETUP_HASHES, PROCESS } from '../content/labs';
import { HoursResult } from './LabsHours';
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

  it('asks for a quote at the start, middle and end of the page', () => {
    expect(html).toMatch(/<a href="#servicos"[^>]*>Ver serviços<\/a>/);
    const links = html.match(/<a [^>]*href="\/contato"[^>]*>Pedir orçamento<\/a>/g) ?? [];
    expect(links.length).toBeGreaterThanOrEqual(3);
    expect(html).not.toContain('Falar do projeto');
    expect(html).not.toContain('Começar um projeto');
  });

  it('puts the three chapters and the turn in a labelled carousel, only the first one readable', () => {
    expect(html).toMatch(/<section class="lb-carousel" aria-roledescription="carrossel" aria-label="Da tarefa manual ao automático"/);
    const slides = [...html.matchAll(/<div class="lb-slide" role="group" id="historia-([a-z]+)" aria-roledescription="slide" aria-label="(\d) de 4"( inert="")?/g)];
    expect(slides.map((m) => [m[1], m[2], Boolean(m[3])])).toEqual([['notas', '1', false], ['extrato', '2', true], ['whatsapp', '3', true], ['virada', '4', true]]);
    expect(html).toMatch(/aria-label="Slide anterior"/);
    expect(html).toMatch(/aria-label="Próximo slide"/);
    expect(html.match(/class="lb-dot"/g)).toHaveLength(4);
    expect(html).toContain('Pausar animação');
    expect(html).not.toContain('data-reveal="" class="lb-slide');
  });

  it('shows today and after as two separate blocks in each chapter', () => {
    expect(html.match(/class="lb-before"/g)).toHaveLength(3);
    expect(html.match(/class="lb-after"/g)).toHaveLength(3);
    
  });

  it('renders the yearly hours calculator empty', () => {
    expect(html).toContain('Quanto tempo isso leva por ano?');
    expect(html).toContain('Horas por semana em tarefa repetida');
    expect(html).toContain('Use a sua estimativa.');
    expect(html).toMatch(/<input [^>]*inputMode="decimal"[^>]*value=""/i);
    expect(html).toMatch(/<input [^>]*type="text"/);
    expect(html).toMatch(/<output [^>]*aria-live="polite"[^>]*><p[^>]*>Preencha para ver o total\.<\/p><\/output>/);
  });

  it.each([
    ['', 'Preencha para ver o total.'],
    ['200', 'Informe um número maior que 0, até 168.'],
    ['abc', 'Informe um número maior que 0, até 168.'],
    ['25,5', '1.326 horas por ano Conta: suas horas por semana vezes 52 semanas.'],
  ])('answers %j with %s', (raw, text) => {
    const out = renderToStaticMarkup(<HoursResult raw={raw} />).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    expect(out).toBe(text);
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
    for (const id of ['desafios', 'fluxo', 'diferenciais']) expect(ids).not.toContain(id);
  });

  it('orders the sections and ids as designed', () => {
    const order = ['horas', 'servicos', 'projetos', 'processo', 'perguntas', 'comecar'];
    const pos = [html.indexOf('class="lb-story"'), ...order.map((id) => html.indexOf(`<section id="${id}"`))];
    expect(pos.every((p) => p > 0)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
    expect([...LABS_SECTION_IDS]).toEqual(order);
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
    expect(html).toMatch(/<a [^>]*href="\/contato"[^>]*>Pedir orçamento<\/a>/);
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

  it('scopes the light home theme with class lb-home and leaves the backdrop to the layout', () => {
    expect(html).toContain('class="lb-home"');
    expect(html).not.toContain('lb-backdrop');
  });

  it('keeps one notebook beside the headline and three illustrative notes', () => {
    expect(html.match(/class="lb-nb-stage"/g)).toHaveLength(1);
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

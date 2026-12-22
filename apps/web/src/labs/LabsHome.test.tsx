import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LABS_SECTION_IDS, LEGACY_SETUP_HASHES, PROBLEMS } from '../content/labs';
import { LabsHome } from '../pages/LabsHome';

const html = renderToStaticMarkup(
  <MemoryRouter>
    <LabsHome />
  </MemoryRouter>,
);

describe('LabsHome markup', () => {
  it('has a single h1 with the headline', () => {
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    const h1 = /<h1[^>]*>(.*?)<\/h1>/.exec(html)![1]!.replace(/<[^>]+>/g, '');
    expect(h1).toBe('Tecnologia inteligente. Operações extraordinárias.');
  });

  it('renders the two CTAs with the right targets', () => {
    expect(html).toMatch(/<a href="#servicos"[^>]*>Explorar soluções<\/a>/);
    expect(html).toMatch(/<a [^>]*href="\/contato"[^>]*>Iniciar um projeto<\/a>/);
  });

  it('renders the 7 problems with their solutions', () => {
    expect(PROBLEMS).toHaveLength(7);
    expect(html.match(/<h3>/g)).toHaveLength(7);
    for (const p of PROBLEMS) {
      expect(html).toContain(p.problem);
      expect(html).toContain(p.solution);
    }
    expect(html).toContain('Sua operação pode funcionar melhor.');
  });

  it('keeps section ids unique and clear of the legacy Setup hashes', () => {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(LEGACY_SETUP_HASHES as readonly string[]).not.toContain(id);
    for (const id of ['desafios', 'servicos', 'projetos', 'processo']) expect(ids).toContain(id);
    expect(LABS_SECTION_IDS).toContain('desafios');
  });

  it('uses no inline style (CSP) and hides decorative art from assistive tech', () => {
    expect(html).not.toContain('style=');
    expect(html).toContain('class="lb-hero-art" aria-hidden="true"');
    expect(html).toContain('class="lb-glow" aria-hidden="true"');
  });
});

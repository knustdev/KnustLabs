import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { SHOWCASES } from '../content/showcase';
import { LabsProject } from '../pages/LabsProject';

const render = (slug: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/projetos/${slug}`]}>
      <Routes>
        <Route path="/projetos/:slug" element={<LabsProject />} />
      </Routes>
    </MemoryRouter>,
  );

describe('ProjectTour on the project page', () => {
  it.each(Object.keys(SHOWCASES))('shows the steps of %s with only the first screen in the DOM', (slug) => {
    const { steps } = SHOWCASES[slug]!;
    const html = render(slug);
    expect(html.match(/<img /g)).toHaveLength(1);
    expect(html).toContain(steps[0]!.image);
    expect(html).toContain(`srcSet="${steps[0]!.mobileImage}"`);
    expect(html).toContain('fetchPriority="high"');
    expect(html).not.toContain('loading="lazy"');
    expect(html).toContain('width="1440" height="900"');
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    for (const s of steps) expect(html).toContain(s.title);
    for (const label of ['Anterior', 'Próximo', 'Pausar', SHOWCASES[slug]!.badge]) expect(html).toContain(label);
    expect(html.match(/<svg class="lb-tour-spot[^"]*"[^>]*aria-hidden="true"/g)).toHaveLength(2);
    expect(html).not.toContain('style=');
    expect(html).not.toContain('class="lb-art"');
  });

  it('keeps the drawn art on projects without captures', () => {
    const html = render('automacao-dominio-web');
    expect(html).toContain('class="lb-art"');
    expect(html).not.toContain('lb-tour');
    expect(html).not.toContain('<img');
  });
});

import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LabsLayout } from '../labs/LabsLayout';
import { LabsNotFound } from './LabsNotFound';

const renderAt = (path: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<LabsLayout />}>
          <Route path="/" element={<p>home</p>} />
          <Route path="*" element={<LabsNotFound />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

describe('404 inside the Labs layout', () => {
  it('renders the friendly message with the Labs header and footer around it', () => {
    const html = renderAt('/rota-que-nao-existe');
    expect(html).toMatch(/<h1[^>]*>Página não encontrada<\/h1>/);
    expect(html).toContain('class="labs-home"');
    expect(html).toContain('<header');
    expect(html).toContain('<footer');
    expect(html).toMatch(/<a [^>]*href="\/"[^>]*>Voltar ao início<\/a>/);
    expect(html).not.toContain('style=');
  });

  it('is the catch-all route in the Labs block of main.tsx, not in the Layout block', () => {
    const main = readFileSync(new URL('../main.tsx', import.meta.url), 'utf8');
    expect(main).toContain("{ path: '*', element: <LabsNotFound /> }");
    expect(main).not.toContain("element: <NotFound />");
  });
});

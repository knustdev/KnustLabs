import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PROJECTS, SERVICES } from '../content/labs';
import { LabsContact } from '../pages/LabsContact';
import { LabsHome } from '../pages/LabsHome';
import { LabsNotFound } from '../pages/LabsNotFound';
import { LabsProject } from '../pages/LabsProject';
import { LabsService } from '../pages/LabsService';
import { Legal } from '../pages/Legal';
import { LabsLayout } from './LabsLayout';

// The Knust Labs site and the Knust AI Setup are separate: no Labs page leads to /setup.
// ponytail: this mirrors the routes of main.tsx; the browser test checks the real router.
const legal = ['termos', 'privacidade', 'cancelamento', 'reembolso'] as const;
const paths = [
  '/', '/contato', '/nao-existe',
  ...SERVICES.map((s) => `/servicos/${s.slug}`),
  ...PROJECTS.map((p) => `/projetos/${p.slug}`),
  ...legal.map((k) => `/${k}`),
];

const render = (path: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<LabsLayout />}>
          <Route path="/" element={<LabsHome />} />
          <Route path="/servicos/:slug" element={<LabsService />} />
          <Route path="/projetos/:slug" element={<LabsProject />} />
          <Route path="/contato" element={<LabsContact />} />
          {legal.map((k) => <Route key={k} path={`/${k}`} element={<Legal kind={k} />} />)}
          <Route path="*" element={<LabsNotFound />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

const source = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');

describe('Knust Labs is separate from Knust AI Setup', () => {
  it.each(paths)('%s has no link to /setup', (path) => {
    expect(render(path)).not.toMatch(/href="\/setup[#?"/]/);
  });

  it('has no link to /setup in the noscript fallback', () => {
    expect(source('../../index.html')).not.toContain('href="/setup');
  });

  it('never redirects a Labs address to /setup', () => {
    for (const file of ['./LabsLayout.tsx', '../content/labs.ts']) expect(source(file)).not.toMatch(/['"`]\/setup/);
  });

  it.each(paths)('%s has no link to the Setup login', (path) => {
    expect(render(path)).not.toContain('href="/entrar"');
  });

  it('serves the legal pages inside the Labs shell', () => {
    const [, labsRoutes = '', setupRoutes = ''] = source('../main.tsx').split(/element: <(?:Labs)?Layout \/>,/);
    for (const k of legal) {
      expect(labsRoutes).toContain(`path: '/${k}'`);
      expect(setupRoutes).not.toContain(`path: '/${k}'`);
    }
  });
});

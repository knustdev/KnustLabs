import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, test } from 'vitest';
import { Assistant } from './Assistant';
import { Installation } from './Installation';
import { TutorialDetail } from './TutorialDetail';

test('new stub pages are honest placeholders', () => {
  for (const [el, title] of [
    [<Installation key="i" />, 'Instalação'],
    [<Assistant key="a" />, 'Assistente IA'],
  ] as const) {
    const h = renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>);
    expect(h).toContain(title);
    expect(h).toContain('Em preparação');
    expect(h).not.toMatch(/\sstyle=/);
  }
});

test('tutorial detail shows humanized slug and placeholder', () => {
  const h = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/conta/tutoriais/primeiros-passos']}>
      <Routes>
        <Route path="/conta/tutoriais/:slug" element={<TutorialDetail />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(h).toContain('Primeiros passos');
  expect(h).toContain('Em preparação');
});

import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { PORTAL_NAV } from './nav';
import { PortalSidebar } from './PortalShell';

const html = (path: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <PortalSidebar onLogout={() => undefined} />
    </MemoryRouter>,
  );

test('sidebar has 8 links inside a labelled nav', () => {
  const h = html('/conta');
  expect(PORTAL_NAV).toHaveLength(8);
  expect(h).toMatch(/<nav aria-label="[^"]+"/);
  expect(h.match(/<a /g)?.length).toBe(8 + 1); // 8 nav links + wordmark
  expect(h).toContain('Sair');
});

test('only the active route has aria-current', () => {
  const h = html('/conta/downloads');
  expect(h.match(/aria-current="page"/g)).toHaveLength(1);
  expect(h).toMatch(/href="\/conta\/downloads"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/conta\/downloads"/);
});

test('overview is not active on nested routes (end match)', () => {
  expect(html('/conta/suporte')).not.toMatch(/aria-current="page"[^>]*href="\/conta"[ >]/);
});

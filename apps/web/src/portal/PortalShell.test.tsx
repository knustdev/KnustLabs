import { readFileSync } from 'node:fs';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import { PortalTopbar } from './components/PortalTopbar';
import { PORTAL_NAV } from './nav';
import { PortalShell, PortalSidebar } from './PortalShell';

vi.mock('./usePortalData', () => ({
  PortalDataProvider: ({ children }: { children: ReactNode }) => children,
  usePortalData: () => ({ logout: () => undefined, user: { status: 'ready', data: { email: 'cliente@exemplo.test' } } }),
}));

const html = (path: string, collapsed = false) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <PortalSidebar id="portal-sidebar" onLogout={() => undefined} collapsed={collapsed} onToggleCollapse={() => undefined} />
    </MemoryRouter>,
  );

test('sidebar has 10 links inside a labelled nav', () => {
  const h = html('/conta');
  expect(PORTAL_NAV).toHaveLength(10);
  expect(h).toMatch(/<nav aria-label="[^"]+"/);
  expect(h.match(/<a /g)?.length).toBe(10 + 2); // 10 nav links + wordmark + "Minha conta"
  expect(h).toContain('Sair');
  expect(h).toContain('Minha conta');
});

test('only the active route has aria-current', () => {
  const h = html('/conta/downloads');
  expect(h.match(/aria-current="page"/g)).toHaveLength(1);
  expect(h).toMatch(/href="\/conta\/downloads"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/conta\/downloads"/);
});

test('overview is not active on nested routes (end match)', () => {
  expect(html('/conta/suporte')).not.toMatch(/aria-current="page"[^>]*href="\/conta"[ >]/);
});

test('collapse button exposes aria-expanded and aria-controls; collapsed adds tooltips and a dynamic label', () => {
  const open = html('/conta');
  expect(open).toMatch(/aria-expanded="true"[^>]*aria-controls="portal-sidebar"|aria-controls="portal-sidebar"[^>]*aria-expanded="true"/);
  const closed = html('/conta', true);
  expect(closed).toContain('aria-expanded="false"');
  expect(open).toContain('aria-label="Recolher menu"');
  expect(closed).toContain('aria-label="Expandir menu"');
  // 10 itens + "Minha conta" + "Sair", cada um ligado ao seu balão acessível (sem title).
  expect(closed.match(/role="tooltip"/g)).toHaveLength(12);
  expect(closed).toMatch(/aria-describedby="([^"]+)"[^>]*href="\/conta\/downloads"|href="\/conta\/downloads"[^>]*aria-describedby="([^"]+)"/);
  expect(closed).not.toContain('title="');
  expect(open).not.toContain('role="tooltip"');
});

test('footer profile links to settings and the shell passes the account e-mail to it', () => {
  expect(html('/conta')).toMatch(/<a [^>]*class="kp-profile[^"]*"[^>]*href="\/conta\/configuracoes"/);
  const shell = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/conta']}>
      <PortalShell />
    </MemoryRouter>,
  );
  expect(shell).toMatch(/class="kp-profile[^"]*"[\s\S]*?>cliente@exemplo\.test</);
});

test('shell markup has no inline style', () => {
  const shell = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/conta/tutoriais/ola-mundo']}>
      <PortalSidebar id="portal-sidebar" onLogout={() => undefined} onToggleCollapse={() => undefined} />
      <PortalTopbar onLogout={() => undefined} />
    </MemoryRouter>,
  );
  expect(shell).not.toMatch(/\sstyle=/);
});

test('topbar: breadcrumbs, search combobox, assistant link, empty notifications, no fake counter', () => {
  const h = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/conta/tutoriais/ola-mundo']}>
      <PortalTopbar onLogout={() => undefined} />
    </MemoryRouter>,
  );
  expect(h).toContain('Ola mundo');
  expect(h).toContain('role="combobox"');
  expect(h).toContain('href="/conta/assistente"');
  expect(h).toContain('Nenhuma notificação');
  expect(h).toContain('Minha conta');
});

test('sidebar groups links under labelled sections', () => {
  const h = html('/conta');
  for (const group of ['Principal', 'Conteúdo e aprendizado', 'Conta e licenciamento', 'Suporte', 'Configurações']) {
    expect(h).toContain(`>${group}</p>`);
  }
  expect(h.indexOf('>Principal</p>')).toBeLessThan(h.indexOf('>Conteúdo e aprendizado</p>'));
  expect(h.indexOf('>Conteúdo e aprendizado</p>')).toBeLessThan(h.indexOf('>Conta e licenciamento</p>'));
});

test('shell mounts the toast region inside .kp-shell', () => {
  const h = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/conta']}>
      <PortalShell />
    </MemoryRouter>,
  );
  expect(h.indexOf('class="ui-toast-region"')).toBeGreaterThan(h.indexOf('class="kp-shell"'));
});

test('portal.css uses only --kp-* tokens for the replaced variables and no glass card', () => {
  const css = readFileSync(new URL('./portal.css', import.meta.url), 'utf8');
  expect(css).not.toMatch(/--accent-ink|--surface-2/);
  expect(css.match(/\.kp-card \{[^}]*\}/)?.[0]).not.toMatch(/k-glass|backdrop-filter/);
});

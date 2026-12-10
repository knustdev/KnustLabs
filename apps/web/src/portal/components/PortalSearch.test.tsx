import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import { PORTAL_NAV } from '../nav';
import { filterEntries, PortalSearch } from './PortalSearch';

const entries = [...PORTAL_NAV.map((n) => ({ label: n.label, to: n.to })), { label: 'Alterar senha', to: '/conta/configuracoes', hint: 'Configurações' }];

test('filters ignoring accents and case', () => {
  expect(filterEntries('licenca', entries).map((e) => e.to)).toEqual(['/conta/licenca']);
  expect(filterEntries('CONFIGURAÇÕES', entries).map((e) => e.to)).toEqual(['/conta/configuracoes', '/conta/configuracoes']);
  expect(filterEntries('senha', entries)).toHaveLength(1);
  expect(filterEntries('   ', entries)).toEqual([]);
  expect(filterEntries('zzzz', entries)).toEqual([]);
});

test('filtering does not touch the network', () => {
  const f = vi.spyOn(globalThis, 'fetch');
  filterEntries('down', entries);
  renderToStaticMarkup(
    <MemoryRouter>
      <PortalSearch />
    </MemoryRouter>,
  );
  expect(f).not.toHaveBeenCalled();
  f.mockRestore();
});

test('renders an accessible closed combobox with a hidden listbox', () => {
  const h = renderToStaticMarkup(
    <MemoryRouter>
      <PortalSearch />
    </MemoryRouter>,
  );
  expect(h).toContain('role="combobox"');
  expect(h).toContain('aria-expanded="false"');
  expect(h).toContain('role="listbox"');
  expect(h).toMatch(/class="kp-search-pop" hidden/);
  expect(h).not.toMatch(/\sstyle=/);
});

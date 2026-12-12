import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Table } from './Table';

interface Invoice {
  id: string;
  valor: string;
}

const rows: Invoice[] = [
  { id: 'a1', valor: 'R$ 10,00' },
  { id: 'b2', valor: 'R$ 20,00' },
];

const columns = [
  { key: 'id', header: 'Fatura', render: (r: Invoice) => r.id },
  { key: 'valor', header: 'Valor', align: 'end' as const, render: (r: Invoice) => r.valor },
];

describe('Table', () => {
  it('renders caption, column headers with scope="col" and one row per item', () => {
    const h = renderToStaticMarkup(<Table caption="Faturas" columns={columns} rows={rows} getRowKey={(r) => r.id} />);
    expect(h).toContain('<caption>Faturas</caption>');
    expect(h.match(/<th scope="col"/g)).toHaveLength(2);
    expect(h.match(/<tr>/g)).toHaveLength(3);
    expect(h).toContain('>Fatura</th>');
  });

  it('labels each cell with its column header for the mobile list', () => {
    const h = renderToStaticMarkup(<Table caption="Faturas" columns={columns} rows={rows} getRowKey={(r) => r.id} />);
    expect(h).toContain('data-label="Valor"');
    expect(h).toMatch(/<td data-label="Valor" data-align="end">R\$ 10,00<\/td>/);
  });

  it('applies alignment to header and cell', () => {
    const h = renderToStaticMarkup(<Table caption="Faturas" columns={columns} rows={rows} getRowKey={(r) => r.id} />);
    expect(h).toMatch(/<th scope="col" data-align="end">Valor<\/th>/);
  });

  it('css stacks below 640px and breaks long words', () => {
    const css = readFileSync(new URL('../design/components.css', import.meta.url), 'utf8');
    expect(css).toMatch(/@media \(max-width: 39\.999rem\)[\s\S]*\.ui-table td \{ display: grid/);
    expect(css).toMatch(/\.ui-table th, \.ui-table td \{[^}]*overflow-wrap: anywhere/);
  });
});

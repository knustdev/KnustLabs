import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DataList, Table } from './DataList';

describe('DataList', () => {
  it('renders dl/dt/dd and marks the key value', () => {
    const h = renderToStaticMarkup(
      <DataList items={[{ label: 'Plano', value: 'Pro', highlight: true }, { label: 'Status', value: 'Ativo' }]} />,
    );
    expect(h).toContain('<dl class="ui-dl">');
    expect(h).toContain('<dt>Plano</dt>');
    expect(h).toContain('<dd data-key="true">Pro</dd>');
    expect(h).toContain('<dd>Ativo</dd>');
  });
});

describe('Table', () => {
  const rows = [{ id: 'a', name: 'Alfa', total: '10' }, { id: 'b', name: 'Beta', total: '20' }];
  const h = renderToStaticMarkup(
    <Table
      caption="Faturas"
      rowKey={(r) => r.id}
      rows={rows}
      columns={[
        { key: 'n', header: 'Nome', cell: (r) => r.name },
        { key: 't', header: 'Total', cell: (r) => r.total, align: 'end' },
      ]}
    />,
  );
  it('has caption, column headers with scope and a row per item', () => {
    expect(h).toContain('<caption>Faturas</caption>');
    expect(h).toContain('<th scope="col">Nome</th>');
    expect(h.match(/<tr>/g)).toHaveLength(3);
  });
  it('cells carry data-label for the stacked layout', () => {
    expect(h).toContain('<td data-label="Nome">Alfa</td>');
    expect(h).toContain('<td data-label="Total" data-align="end">10</td>');
  });
  it('css stacks below 640px and breaks long words', () => {
    const css = readFileSync(new URL('../design/components.css', import.meta.url), 'utf8');
    expect(css).toMatch(/@media \(max-width: 39\.999rem\)[\s\S]*\.ui-table td \{ display: grid/);
    expect(css).toMatch(/\.ui-table th, \.ui-table td \{[^}]*overflow-wrap: anywhere/);
  });
});

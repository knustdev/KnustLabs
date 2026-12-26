import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DataList } from './DataList';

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

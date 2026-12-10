import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Notice } from './Notice';

describe('Notice', () => {
  it('error is an alert with a screen reader prefix', () => {
    const h = renderToStaticMarkup(<Notice tone="error">Falhou</Notice>);
    expect(h).toContain('role="alert"');
    expect(h).toContain('ui-notice--error');
    expect(h).toContain('Erro: ');
    expect(h).toContain('Falhou');
  });
  it.each([
    ['info', 'Informação'],
    ['success', 'Sucesso'],
    ['warning', 'Atenção'],
  ] as const)('%s is a status', (tone, prefix) => {
    const h = renderToStaticMarkup(<Notice tone={tone}>x</Notice>);
    expect(h).toContain('role="status"');
    expect(h).toContain(`${prefix}: `);
  });
  it('defaults to info and renders the title', () => {
    const h = renderToStaticMarkup(<Notice title="Aviso">x</Notice>);
    expect(h).toContain('ui-notice--info');
    expect(h).toContain('<p class="ui-notice-title">Aviso</p>');
  });
});

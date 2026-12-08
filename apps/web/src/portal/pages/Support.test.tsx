import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Support } from './Support';

describe('Support', () => {
  it('states that requests are unavailable', () => {
    const h = renderToStaticMarkup(<Support />);
    expect(h).toContain('Solicitações de suporte');
    expect(h).toContain('ainda não está disponível');
    expect(h).toContain('Esta página não envia mensagens.');
  });

  it('renders no form or input that would pretend to send', () => {
    const h = renderToStaticMarkup(<Support />);
    expect(h).not.toMatch(/<form|<input|<textarea|<select/);
  });
});

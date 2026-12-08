import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Field } from './Field';

describe('Field', () => {
  it('associates label and input', () => {
    const h = renderToStaticMarkup(<Field label="E-mail" id="email" type="email" />);
    expect(h).toContain('<label for="email"');
    expect(h).toContain('id="email"');
    expect(h).not.toContain('aria-invalid');
    expect(h).not.toContain('aria-describedby');
  });

  it('generates an id when none is given', () => {
    const h = renderToStaticMarkup(<Field label="Nome" />);
    const id = /<input[^>]*id="([^"]+)"/.exec(h)?.[1];
    expect(id).toBeTruthy();
    expect(h).toContain(`for="${id}"`);
  });

  it('error sets aria-invalid, alert and describedby', () => {
    const h = renderToStaticMarkup(<Field label="E-mail" id="e" hint="Use o corporativo" error="Inválido" />);
    expect(h).toContain('aria-invalid="true"');
    expect(h).toContain('aria-describedby="e-hint e-error"');
    expect(h).toContain('id="e-error" role="alert"');
    expect(h).toContain('Inválido');
  });

  it('required sets required and aria-required', () => {
    const h = renderToStaticMarkup(<Field label="x" required />);
    expect(h).toContain('required');
    expect(h).toContain('aria-required="true"');
  });

  it('keeps disabled and extra classes', () => {
    const h = renderToStaticMarkup(<Field label="x" disabled className="extra" />);
    expect(h).toContain('disabled');
    expect(h).toContain('ui-input extra');
  });
});

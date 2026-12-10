import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Callout } from './Callout';

describe('Callout', () => {
  it('alert uses role=alert', () => {
    const h = renderToStaticMarkup(<Callout tone="alert" title="Atenção">Falhou</Callout>);
    expect(h).toContain('role="alert"');
    expect(h).toContain('kp-surface--alert');
    expect(h).toContain('Atenção');
  });
  it('notice and info use role=status', () => {
    expect(renderToStaticMarkup(<Callout tone="notice">x</Callout>)).toContain('role="status"');
    expect(renderToStaticMarkup(<Callout>x</Callout>)).toContain('role="status"');
  });
  it('static tones have no live role and no inline style', () => {
    const h = renderToStaticMarkup(<Callout tone="tip" icon="T">dica</Callout>);
    expect(h).not.toContain('role=');
    expect(h).toContain('kp-surface--tip');
    expect(h).not.toMatch(/\sstyle=/);
  });
});

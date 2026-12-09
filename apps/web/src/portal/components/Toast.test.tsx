import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ToastProvider, useToast } from './Toast';

function Probe() {
  return <span>{useToast() ? 'provider' : 'none'}</span>;
}

describe('Toast', () => {
  it('renders a single polite live region', () => {
    const h = renderToStaticMarkup(<ToastProvider><Probe /></ToastProvider>);
    expect(h.match(/aria-live="polite"/g)).toHaveLength(1);
    expect(h).toContain('provider');
    expect(h).not.toMatch(/\sstyle=/);
  });
  it('useToast is null without a provider', () => {
    expect(renderToStaticMarkup(<Probe />)).toContain('none');
  });
});

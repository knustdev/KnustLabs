import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { useBillingPortal } from './useBillingPortal';

function Probe() {
  const { busy, error, manage } = useBillingPortal('t');
  return <span data-busy={busy} data-error={error} data-fn={typeof manage} />;
}

describe('useBillingPortal', () => {
  it('starts idle with a manage function', () => {
    const h = renderToStaticMarkup(<Probe />);
    expect(h).toContain('data-busy="false"');
    expect(h).toContain('data-error="false"');
    expect(h).toContain('data-fn="function"');
  });
});

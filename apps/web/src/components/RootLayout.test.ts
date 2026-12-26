import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { scrollKey } from './RootLayout';

describe('scrollKey', () => {
  it('separates full loads by page and anchor, so one page never restores the scroll of another', () => {
    const at = (pathname: string, hash = '') => scrollKey({ key: 'default', pathname, hash });
    expect(at('/setup')).toBe('/setup');
    expect(at('/', '#servicos')).toBe('/#servicos');
    expect(at('/contato')).not.toBe(at('/setup'));
  });

  it('keeps the history entry key after client-side navigation', () => {
    expect(scrollKey({ key: 'abc123', pathname: '/', hash: '' })).toBe('abc123');
  });

  it('is what ScrollRestoration uses', () => {
    expect(readFileSync(new URL('./RootLayout.tsx', import.meta.url), 'utf8')).toContain('<ScrollRestoration getKey={scrollKey} />');
  });
});

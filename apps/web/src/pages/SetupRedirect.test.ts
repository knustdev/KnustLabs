import { describe, expect, it } from 'vitest';
import { setupRedirectTarget } from './SetupRedirect';

describe('setupRedirectTarget', () => {
  it('sends / to /setup keeping the hash', () => {
    expect(setupRedirectTarget('#planos')).toEqual({ pathname: '/setup', hash: '#planos' });
  });

  it('sends / without hash to /setup with empty hash', () => {
    expect(setupRedirectTarget('')).toEqual({ pathname: '/setup', hash: '' });
  });
});

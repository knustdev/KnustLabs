import { describe, expect, it } from 'vitest';
import { changesPage } from './AppLink';

describe('changesPage', () => {
  it('is true only when the pathname changes', () => {
    expect(changesPage('/contato?servico=x', '/')).toBe(true);
    expect(changesPage({ pathname: '/setup', hash: 'planos' }, '/entrar')).toBe(true);
    expect(changesPage('/setup#planos', '/setup')).toBe(false);
    expect(changesPage('#conteudo', '/')).toBe(false);
  });
});

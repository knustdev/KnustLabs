import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PRIVACY, PRIVACY_EMAIL } from '../content/privacy';
import { Legal } from './Legal';

const render = (kind: 'privacidade' | 'termos') =>
  renderToStaticMarkup(
    <MemoryRouter>
      <Legal kind={kind} />
    </MemoryRouter>,
  );

describe('Legal', () => {
  it('publishes the privacy policy with the contact e-mail', () => {
    const html = render('privacidade');
    for (const s of PRIVACY.sections) expect(html).toContain(s.title);
    expect(html).toContain(PRIVACY_EMAIL);
    expect(html).not.toContain('pendente de definição');
  });

  it('keeps the other documents pending', () => {
    expect(render('termos')).toContain('pendente de definição');
  });

  it('publishes no tax id or placeholder', () => {
    expect(JSON.stringify(PRIVACY)).not.toMatch(/CPF|CNPJ|\d{11}|\[(Inserir|Preencher)/);
  });
});

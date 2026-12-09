import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Support } from './Support';

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <Support />
    </MemoryRouter>,
  );

describe('Support', () => {
  it('says the contact channel is not defined yet, invents none', () => {
    const h = render();
    expect(h).toContain('Canal de contato ainda não definido');
    expect(h).not.toMatch(/mailto:|@[a-z0-9-]+\.[a-z]{2,}/i);
  });

  it('answers FAQ only with product facts', () => {
    const h = render();
    expect(h).toContain('5 cópias por dia');
    expect(h).toContain('confirmação do pagamento');
    expect(h).toContain('href="/conta/instalacao"');
  });

  it('shows honest "soon" card for tickets and links to the assistant', () => {
    const h = render();
    expect(h).toContain('Chamados em breve');
    expect(h).toContain('href="/conta/assistente"');
  });

  it('renders no form or input that would pretend to send', () => {
    // O AssistantDock (último filho) tem o chat; a checagem vale só para a página.
    const page = render().split('<div class="ad">')[0];
    expect(page).not.toMatch(/<form|<input|<textarea|<select/);
  });
});

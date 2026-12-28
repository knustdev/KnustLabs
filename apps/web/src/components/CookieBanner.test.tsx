import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PRIVACY } from '../content/privacy';
import { CookieBanner, CookiePreferencesButton } from './CookieBanner';

describe('CookieBanner', () => {
  const html = renderToStaticMarkup(<MemoryRouter><CookieBanner /></MemoryRouter>);

  it('shows while there is no choice, as a named region and not a focus-trapping dialog', () => {
    expect(html).toContain('<section');
    expect(html).toContain('aria-labelledby="cookie-title"');
    expect(html).not.toContain('<dialog');
    expect(html).not.toContain('aria-modal');
    expect(html).not.toContain('style=');
  });

  it('offers accept and reject with the same emphasis and links to the privacy policy', () => {
    const classes = [...html.matchAll(/<button[^>]*class="([^"]*)"[^>]*><span[^>]*>(Aceitar|Recusar)</g)];
    expect(classes.map((m) => m[2])).toEqual(['Aceitar', 'Recusar']);
    expect(classes[0]![1]).toBe(classes[1]![1]);
    expect(html).toContain('href="/privacidade"');
  });

  it('gives no blanket consent for things that do not exist yet', () => {
    expect(html).toContain('Se criarmos itens opcionais, perguntaremos de novo.');
    expect(html).not.toContain('venham a existir');
    const policy = JSON.stringify(PRIVACY.sections.find((s) => s.title.startsWith('11.'))!.body);
    expect(policy).toContain('perguntaremos de novo');
    expect(policy).toContain('rodapé das páginas públicas do site');
    expect(policy).toContain('/setup já foi vista');
    expect(policy).toContain('posição de rolagem');
  });

  it('has a footer button to reopen the preferences', () => {
    const button = renderToStaticMarkup(<CookiePreferencesButton />);
    expect(button).toContain('type="button"');
    expect(button).toContain('Preferências de cookies');
  });
});

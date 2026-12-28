import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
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

  it('has a footer button to reopen the preferences', () => {
    const button = renderToStaticMarkup(<CookiePreferencesButton />);
    expect(button).toContain('type="button"');
    expect(button).toContain('Preferências de cookies');
  });
});

import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Eyebrow, Heading, TextLink } from './Typography';

describe('Eyebrow', () => {
  it('renders a paragraph with the eyebrow class', () => {
    expect(renderToStaticMarkup(<Eyebrow>Rótulo</Eyebrow>)).toBe('<p class="ui-eyebrow">Rótulo</p>');
  });
});

describe('Heading', () => {
  it('uses the real heading level with a default size', () => {
    const h = renderToStaticMarkup(<Heading level={2}>Título</Heading>);
    expect(h).toContain('<h2');
    expect(h).toContain('ui-h--lg');
  });
  it('size is independent of the level', () => {
    const h = renderToStaticMarkup(<Heading level={1} size="display">T</Heading>);
    expect(h).toContain('<h1');
    expect(h).toContain('ui-h--display');
  });
});

describe('TextLink', () => {
  it('internal href is a plain anchor without target', () => {
    const h = renderToStaticMarkup(<TextLink href="/conta">Conta</TextLink>);
    expect(h).toContain('href="/conta"');
    expect(h).not.toContain('target=');
  });
  it('external href opens safely in a new tab', () => {
    const h = renderToStaticMarkup(<TextLink href="https://example.com">x</TextLink>);
    expect(h).toContain('target="_blank"');
    expect(h).toContain('rel="noopener noreferrer"');
  });
  it('to renders a router link', () => {
    const h = renderToStaticMarkup(<MemoryRouter><TextLink to="/entrar">Entrar</TextLink></MemoryRouter>);
    expect(h).toContain('href="/entrar"');
    expect(h).toContain('ui-link');
  });
});

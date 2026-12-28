import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LABS_CTA, LABS_NAV } from '../content/labs';
import { LabsHeader, navIndexOfSection, navIndicatorTarget, nextMenuState } from './LabsHeader';

const html = renderToStaticMarkup(
  <MemoryRouter>
    <LabsHeader />
  </MemoryRouter>,
);

describe('LabsHeader markup', () => {
  it('renders brand, four nav items and the CTA', () => {
    expect(html).toContain('KNUST LABS');
    for (const n of LABS_NAV) expect(html).toContain(`href="${n.to}"`);
    expect(LABS_NAV.map((n) => n.label)).toEqual(['Serviços', 'Projetos', 'Processo', 'Contato']);
    // The default route is the home, where the top button asks for a quote.
    expect(html).toContain('Pedir orçamento');
    expect(html).not.toContain(LABS_CTA.label);
    const inner = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/contato']}>
        <LabsHeader />
      </MemoryRouter>,
    );
    expect(inner).toContain(LABS_CTA.label);
    expect(inner).not.toContain('Pedir orçamento');
    expect(html).toContain('href="/#servicos"');
  });

  it('starts with the menu closed and wired to labs-menu', () => {
    expect(html).toMatch(/aria-expanded="false"[^>]*aria-controls="labs-menu"|aria-controls="labs-menu"[^>]*aria-expanded="false"/);
    expect(html).not.toContain('id="labs-menu"');
  });

  it('uses lb-* classes, never site-header, and no inline style', () => {
    expect(html).toContain('class="lb-header"');
    expect(html).not.toContain('site-header');
    expect(html).not.toContain('style=');
  });
});

describe('nextMenuState', () => {
  it('toggle opens a closed menu and closes an open one', () => {
    expect(nextMenuState('closed', 'toggle')).toBe('open');
    expect(nextMenuState('open', 'toggle')).toBe('closing');
  });

  it('Escape, route change, blur and link click close only an open menu', () => {
    for (const e of ['escape', 'route', 'blur', 'link'] as const) {
      expect(nextMenuState('open', e)).toBe('closing');
      expect(nextMenuState('closed', e)).toBe('closed');
    }
  });

  it('finishes closing only from closing', () => {
    expect(nextMenuState('closing', 'ended')).toBe('closed');
    expect(nextMenuState('open', 'ended')).toBe('open');
  });
});

describe('navIndicatorTarget', () => {
  it('follows hover first, then focus, then the active section', () => {
    expect(navIndicatorTarget(1, 2, 0)).toBe(1);
    expect(navIndicatorTarget(null, 2, 0)).toBe(2);
    expect(navIndicatorTarget(null, null, 0)).toBe(0);
    expect(navIndicatorTarget(null, null, null)).toBe(null);
  });

  it('maps the active section id to its nav index, -1 when none', () => {
    expect(navIndexOfSection('servicos')).toBe(0);
    expect(navIndexOfSection('processo')).toBe(2);
    expect(navIndexOfSection('contato')).toBe(-1);
    expect(navIndexOfSection(null)).toBe(-1);
  });
});

describe('LabsHeader indicator markup', () => {
  it('renders a decorative indicator and no aria-current before a section is active', () => {
    expect(html).toContain('lb-nav-ind');
    expect(html).not.toContain('aria-current');
  });
});

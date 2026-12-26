import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ABOUT, ARC, BENEFITS_SECTION, CREDIBILITY, EDITORIAL, FAQ, FEATURES, HERO, HERO_BAR, HERO_CARDS, NAV, PACKAGE_VIEWS, PRODUCT_STATS, RESOURCE_CARDS, RESOURCES_SECTION, RESULTS, SETUP_DETAILS, STATS_NOTES, STEPS, TRUST } from './landing';

describe('landing content', () => {
  it('has unique nav ids and no empty labels', () => {
    expect(new Set(NAV.map((n) => n.id)).size).toBe(NAV.length);
    for (const n of NAV) expect(n.label.trim()).not.toBe('');
  });

  it('has a <section id> in Landing.tsx for every nav item', () => {
    const src = readFileSync(new URL('../pages/Landing.tsx', import.meta.url), 'utf8');
    for (const n of NAV) expect(src).toMatch(new RegExp(`<(?:Section|section) id="${n.id}"`));
  });

  it('has unique FAQ ids and complete entries', () => {
    expect(new Set(FAQ.map((f) => f.id)).size).toBe(FAQ.length);
    for (const f of FAQ) {
      expect(f.question.trim()).not.toBe('');
      expect(f.answer.trim()).not.toBe('');
    }
  });

  it('marks every feature, step and trust item with an availability', () => {
    for (const item of [...FEATURES, ...STEPS, ...TRUST]) {
      expect(['disponivel', 'planejado']).toContain(item.status);
    }
  });

  it('has the Recursos section copy and six unique cards taken from FEATURES', () => {
    expect(RESOURCES_SECTION.title).toBe('O que vem no pacote.');
    expect(RESOURCE_CARDS).toHaveLength(6);
    expect(new Set(RESOURCE_CARDS.map((c) => c.title)).size).toBe(6);
    for (const c of RESOURCE_CARDS) {
      expect(FEATURES).toContain(c);
      expect(c.description.trim()).not.toBe('');
      expect(c.benefit.trim()).not.toBe('');
    }
    expect(RESOURCE_CARDS.map((c) => c.title)).toContain('Monitor de limites e ponte');
  });

  it('keeps the product counters in sync with the feature copy', () => {
    expect(FEATURES[0]!.description).toContain('Oito agentes');
    expect(FEATURES[1]!.description).toContain('Oito skills');
    expect(PRODUCT_STATS.map((s) => s.value)).toEqual([8, 8, 2]);
    for (const s of PRODUCT_STATS) expect(s.label.trim()).not.toBe('');
  });

  it('has three package views with entries', () => {
    expect(PACKAGE_VIEWS).toHaveLength(3);
    for (const v of PACKAGE_VIEWS) expect(v.entries.length).toBeGreaterThan(0);
  });

  it('has the hero kicker', () => {
    expect(HERO.kicker).toBe('Knust AI Setup');
  });

  it('has four unique hero cards that point to existing sections', () => {
    expect(HERO_CARDS).toHaveLength(4);
    expect(new Set(HERO_CARDS.map((c) => c.title)).size).toBe(4);
    const navIds = NAV.map((n) => n.id);
    for (const c of HERO_CARDS) {
      expect(navIds).toContain(c.target);
      expect(c.text.trim()).not.toBe('');
    }
  });

  it('lists the same prerequisites in the requirements and the FAQ', () => {
    const requirements = SETUP_DETAILS.requirements.join(' ');
    const faq = FAQ.map((f) => f.answer).join(' ');
    for (const tool of ['Node.js 20+', 'Git', 'GitHub CLI']) {
      expect(requirements).toContain(tool);
      expect(faq).toContain(tool);
    }
  });

  it('takes every hero card title from FEATURES or TRUST', () => {
    const realTitles = [...FEATURES, ...TRUST].map((i) => i.title);
    for (const c of HERO_CARDS) expect(realTitles).toContain(c.title);
  });

  it('keeps hero bar numbers only from PRODUCT_STATS and no invented figures', () => {
    const values = HERO_BAR.flatMap((i) => (i.value === undefined ? [] : [i.value]));
    expect(values).toEqual(PRODUCT_STATS.map((s) => s.value));
    const texts = [...HERO_CARDS.flatMap((c) => [c.title, c.text]), ...HERO_BAR.map((i) => i.label)];
    for (const t of texts) expect(t).not.toMatch(/\d|%/);
  });

  it('names only supported tools in the hero bar', () => {
    expect(HERO_BAR.map((i) => i.label)).toContain('Compatível com Claude Code e Codex');
  });

  it('renders exactly one hero-visual in Landing.tsx', () => {
    const src = readFileSync(new URL('../pages/Landing.tsx', import.meta.url), 'utf8');
    expect(src.match(/id="hero-visual"/g)).toHaveLength(1);
  });

  it('keeps hero-visual out of the globe components', () => {
    const dir = fileURLToPath(new URL('../landing/globe', import.meta.url));
    if (!existsSync(dir)) return;
    const files = readdirSync(dir, { recursive: true }) as string[];
    for (const f of files) {
      if (!/\.(tsx?|jsx?|css)$/.test(f) || /\.test\./.test(f)) continue;
      const src = readFileSync(join(dir, f), 'utf8');
      expect(src, f).not.toContain('hero-visual');
    }
  });

  it('never claims absolute security', () => {
    const text = JSON.stringify({ FAQ, FEATURES, STEPS, TRUST }).toLowerCase();
    expect(text).not.toMatch(/100%|totalmente seguro|à prova de/);
  });
});

describe('sections below the hero', () => {
  const landingSrc = readFileSync(new URL('../pages/Landing.tsx', import.meta.url), 'utf8');

  it('keeps every legacy section id in Landing.tsx', () => {
    for (const id of ['hero', 'problema', 'produto', 'recursos', 'demonstracao', 'como-funciona', 'detalhes', 'planos', 'seguranca', 'faq', 'cta']) {
      expect(landingSrc, id).toMatch(new RegExp(`<section id="${id}"`));
    }
  });

  it('has no invented numbers, ratings or quotes in the new copy', () => {
    const text = JSON.stringify({ CREDIBILITY, STATS_NOTES, ABOUT, ARC, BENEFITS_SECTION, RESULTS, EDITORIAL });
    expect(text).not.toMatch(/\d|%|★|“|”/);
  });

  it('uses only the real counters and links the final CTA to real anchors', () => {
    expect(landingSrc).toContain('PRODUCT_STATS.map');
    const cta = landingSrc.slice(landingSrc.indexOf('id="cta"'));
    expect(cta).toContain('to="/setup#planos"');
    expect(cta).toContain('to="/setup#demonstracao"');
  });

  it('states there is no public blog', () => {
    expect(EDITORIAL.text).toMatch(/Ainda não há artigos públicos/);
  });
});

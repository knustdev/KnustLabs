import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FAQ, FEATURES, NAV, PACKAGE_VIEWS, PRODUCT_STATS, RESOURCE_CARDS, RESOURCES_SECTION, STEPS, TRUST } from './landing';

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
    expect(RESOURCES_SECTION.title).toBe('Uma estrutura completa para desenvolver com IA.');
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

  it('never claims absolute security', () => {
    const text = JSON.stringify({ FAQ, FEATURES, STEPS, TRUST }).toLowerCase();
    expect(text).not.toMatch(/100%|totalmente seguro|à prova de/);
  });
});

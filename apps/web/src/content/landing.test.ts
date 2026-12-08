import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FAQ, FEATURES, NAV, STEPS, TRUST } from './landing';

describe('landing content', () => {
  it('has unique nav ids and no empty labels', () => {
    expect(new Set(NAV.map((n) => n.id)).size).toBe(NAV.length);
    for (const n of NAV) expect(n.label.trim()).not.toBe('');
  });

  it('has a <section id> in Landing.tsx for every nav item', () => {
    const src = readFileSync(new URL('../pages/Landing.tsx', import.meta.url), 'utf8');
    for (const n of NAV) expect(src).toMatch(new RegExp(`<section id="${n.id}"`));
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

  it('never claims absolute security', () => {
    const text = JSON.stringify({ FAQ, FEATURES, STEPS, TRUST }).toLowerCase();
    expect(text).not.toMatch(/100%|totalmente seguro|à prova de/);
  });
});

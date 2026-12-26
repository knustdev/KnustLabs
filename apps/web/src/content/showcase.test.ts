import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PROJECTS } from './labs';
import { findShowcase, SHOWCASE_UI, SHOWCASES, type Spot } from './showcase';

const file = (slug: string, name: string) => fileURLToPath(new URL(`../assets/showcase/${slug}/${name}.webp`, import.meta.url));

/** Pixel size from the WebP header (VP8, VP8L or VP8X chunk). */
function webpSize(path: string): [number, number] {
  const b = readFileSync(path);
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (chunk === 'VP8L') return [(b.readUInt32LE(21) & 0x3fff) + 1, ((b.readUInt32LE(21) >> 14) & 0x3fff) + 1];
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

const inside = (s: Spot, width: number, height: number) =>
  s.x >= 0 && s.y >= 0 && s.width > 0 && s.height > 0 && s.x + s.width <= width && s.y + s.height <= height;

describe('showcase content', () => {
  it('covers only the projects with real captures', () => {
    expect(Object.keys(SHOWCASES).sort()).toEqual(['conciliadorzero', 'knust-ai-setup', 'notascan', 'xtconta']);
    for (const slug of Object.keys(SHOWCASES)) expect(PROJECTS.some((p) => p.slug === slug)).toBe(true);
    expect(findShowcase('automacao-dominio-web')).toBeUndefined();
    expect(findShowcase('toString')).toBeUndefined();
  });

  it('walks XtConta from upload to forwarding', () => {
    expect(SHOWCASES.xtconta!.steps.map((s) => s.id)).toEqual(['upload', 'painel', 'revisao', 'correcao', 'aprovado']);
    expect(SHOWCASES['knust-ai-setup']!.steps.map((s) => s.id)).toEqual(['produto', 'recursos', 'demonstracao', 'como-funciona']);
  });

  it('walks ConciliadorZero and NotaScan', () => {
    expect(SHOWCASES.conciliadorzero!.steps.map((s) => s.id)).toEqual(['previa', 'lista', 'lancamentos', 'sugestao', 'confirmada', 'auditoria']);
    expect(SHOWCASES.notascan!.steps.map((s) => s.id)).toEqual(['login', 'escritorio', 'menu']);
    expect(SHOWCASES.notascan!.steps.at(-1)!.caption).toMatch(/módulos fiscais estão em construção/);
  });

  it('never shows the same picture on two steps', () => {
    for (const suffix of ['', '-mobile']) {
      const seen = Object.values(SHOWCASES).flatMap((c) => c.steps.map((s) => readFileSync(file(c.slug, s.id + suffix)).toString('base64')));
      expect(new Set(seen).size).toBe(seen.length);
    }
  });

  it('claims made-up data only where records exist', () => {
    for (const [slug, c] of Object.entries(SHOWCASES)) {
      expect(c.badge).toBe(slug === 'knust-ai-setup' ? 'Tela real' : 'Tela real, dados fictícios');
    }
  });

  it.each(Object.values(SHOWCASES).flatMap((c) => c.steps.map((s) => [c.slug, s.id, s] as const)))(
    '%s/%s has both images within budget, matching sizes and hotspots',
    (slug, id, step) => {
      expect(step.image).toContain(`${slug}/${id}.webp`);
      expect(step.mobileImage).toContain(`${slug}/${id}-mobile.webp`);
      expect(statSync(file(slug, id)).size).toBeLessThanOrEqual(120 * 1024);
      expect(statSync(file(slug, `${id}-mobile`)).size).toBeLessThanOrEqual(45 * 1024);
      expect(webpSize(file(slug, id))).toEqual([1440, 900]);
      expect(webpSize(file(slug, `${id}-mobile`))).toEqual([780, step.mobileHeight]);
      // The phone stage is 780x900; a taller capture would be letterboxed sideways.
      expect(step.mobileHeight).toBeLessThanOrEqual(900);
      expect(inside(step.spot, 1440, 900)).toBe(true);
      expect(inside(step.mobileSpot, 780, step.mobileHeight)).toBe(true);
    },
  );

  it('keeps texts free of digits, percent signs and curly quotes', () => {
    const texts = [
      ...Object.values(SHOWCASE_UI),
      ...Object.values(SHOWCASES).flatMap((c) => [c.windowTitle, c.badge, ...c.steps.flatMap((s) => [s.title, s.caption, s.alt])]),
    ];
    for (const text of texts) expect(text).not.toMatch(/[0-9%“”‘’]/);
  });
});

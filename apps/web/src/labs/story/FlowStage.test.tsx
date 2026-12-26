import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FlowStage } from './FlowStage';
import { createFlowUniforms } from './flowScene';
import { haloFragment, haloVertex, particleFragment, particleVertex } from './flowShaders';

const read = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');

describe('FlowStage SSR', () => {
  const html = renderToStaticMarkup(<FlowStage progressRef={{ current: 0 }} />);
  it('renders only the decorative poster: no canvas, no pause button, no inline style', () => {
    expect(html).toContain('class="lb-story-stage" aria-hidden="true"');
    expect(html).toContain('lb-poster');
    expect(html).not.toContain('<canvas');
    expect(html).not.toContain('<button');
    expect(html).not.toContain('data-running');
    expect(html).not.toContain('style=');
  });
  it('keeps three out of the initial chunk', () => {
    const src = read('FlowStage.tsx');
    expect(src).toContain("import('./flowScene')");
    expect(src).not.toMatch(/^import (?!type )[^;]*'(\.\/flowScene|three)'/m);
  });
});

describe('flow shaders', () => {
  const all = [particleVertex, particleFragment, haloVertex, haloFragment];
  it('every uniform declared in GLSL exists in the scene', () => {
    const declared = all.flatMap((src) => [...src.matchAll(/uniform\s+\w+\s+(\w+)\s*;/g)].map((m) => m[1]!));
    const provided = Object.keys(createFlowUniforms());
    expect(declared.length).toBeGreaterThan(0);
    for (const name of declared) expect(provided).toContain(name);
  });
  it('leaves precision to three and converts the output colour space', () => {
    for (const src of all) expect(src).not.toMatch(/\bprecision\s/);
    for (const src of [particleFragment, haloFragment]) expect(src.trim()).toMatch(/#include <colorspace_fragment>\s*}$/);
  });
});

describe('flow scene failure', () => {
  it('releases the renderer when building the scene throws', () => {
    const src = readFileSync(new URL('./flowScene.ts', import.meta.url), 'utf8');
    expect(src).toMatch(/catch \(err\) \{\s*renderer\.dispose\(\);\s*renderer\.forceContextLoss\(\);\s*canvas\.remove\(\);/);
  });
});

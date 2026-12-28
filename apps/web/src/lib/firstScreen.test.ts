import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { SERVICE_DEMOS, serviceTour } from '../content/serviceDemos';
import { SHOWCASES } from '../content/showcase';
import { FIRST_SCREENS, SERVICE_FIRST_SCREENS, firstScreenMap } from './firstScreen';

describe('first screen preload', () => {
  it('names the first screen of every showcase', () => {
    expect(FIRST_SCREENS).toEqual(Object.fromEntries(Object.values(SHOWCASES).map((s) => [s.slug, s.steps[0]!.id])));
  });

  it('opens each service tour with the first screen of its project', () => {
    const tours = Object.keys(SERVICE_DEMOS).filter((slug) => serviceTour(slug));
    expect(Object.keys(SERVICE_FIRST_SCREENS)).toEqual(tours);
    for (const slug of tours) {
      const project = SERVICE_FIRST_SCREENS[slug]!;
      expect(serviceTour(slug)!.slug).toBe(project);
      expect(serviceTour(slug)!.steps[0]!.id).toBe(FIRST_SCREENS[project]);
    }
  });

  it('maps each slug to the built wide and phone files, skipping what was not emitted', () => {
    const asset = (name: string) => ({ fileName: `assets/${name}-h.webp`, originalFileNames: [`src/assets/showcase/xtconta/${name}.webp`] });
    expect(firstScreenMap([asset('upload'), asset('upload-mobile'), asset('painel')])).toEqual({
      'projetos/xtconta': ['/assets/upload-h.webp', '/assets/upload-mobile-h.webp'],
      'servicos/desenvolvimento-de-software': ['/assets/upload-h.webp', '/assets/upload-mobile-h.webp'],
    });
  });
});

describe('theme-init.js preload', () => {
  const script = readFileSync(new URL('../../public/theme-init.js', import.meta.url), 'utf8');

  /** Runs the script with a fake page and returns the preloaded URLs. */
  function preloads(pathname: string, phone = false) {
    const links: { href?: string }[] = [];
    const content = JSON.stringify({ 'projetos/xtconta': ['/wide', '/phone'], 'servicos/agentes-de-ia': ['/s-wide', '/s-phone'] });
    runInNewContext(script, {
      location: { pathname },
      window: { matchMedia: () => ({ matches: phone }) },
      document: {
        documentElement: { classList: { add: () => {} } },
        querySelector: () => ({ content }),
        createElement: () => ({}),
        head: { appendChild: (link: { href?: string }) => links.push(link) },
      },
    });
    return links.map((l) => l.href);
  }

  it('asks for the first screen of project and service pages, by width', () => {
    expect(preloads('/projetos/xtconta')).toEqual(['/wide']);
    expect(preloads('/projetos/xtconta/', true)).toEqual(['/phone']);
    expect(preloads('/servicos/agentes-de-ia')).toEqual(['/s-wide']);
  });

  it('ignores unknown slugs, including inherited object names', () => {
    for (const path of ['/projetos/constructor', '/servicos/toString', '/projetos/__proto__', '/projetos/nada', '/contato']) {
      expect(preloads(path)).toEqual([]);
    }
  });
});

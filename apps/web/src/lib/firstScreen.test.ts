import { describe, expect, it } from 'vitest';
import { SHOWCASES } from '../content/showcase';
import { FIRST_SCREENS, firstScreenMap } from './firstScreen';

describe('first screen preload', () => {
  it('names the first screen of every showcase', () => {
    expect(FIRST_SCREENS).toEqual(Object.fromEntries(Object.values(SHOWCASES).map((s) => [s.slug, s.steps[0]!.id])));
  });

  it('maps each slug to the built wide and phone files, skipping what was not emitted', () => {
    const asset = (name: string) => ({ fileName: `assets/${name}-h.webp`, originalFileNames: [`src/assets/showcase/xtconta/${name}.webp`] });
    expect(firstScreenMap([asset('upload'), asset('upload-mobile'), asset('painel')])).toEqual({
      xtconta: ['/assets/upload-h.webp', '/assets/upload-mobile-h.webp'],
    });
  });
});

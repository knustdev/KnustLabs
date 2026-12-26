import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { KnustLogo } from './Logo';

it('reads "Knust Labs" as visible text, so the link name can contain it', () => {
  expect(renderToStaticMarkup(<KnustLogo />).replace(/<[^>]*>/g, '')).toBe('Knust Labs');
});

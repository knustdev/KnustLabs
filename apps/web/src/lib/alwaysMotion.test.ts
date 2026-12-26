import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Owner decision (#15): motion always runs; the visitor pauses it with the on-page control instead.
const repo = fileURLToPath(new URL('../../../../', import.meta.url));
const frozen = new Set([
  ...readFileSync(`${repo}docs/holo-manifest.sha256`, 'utf8')
    .split(/\r?\n/)
    .flatMap((line) => line.split(/\s+\*/)[1] ?? [])
    .map((f) => `apps/web/${f}`),
  'apps/web/src/design/holo-protected.css',
]);
const files = (dir: string): string[] =>
  readdirSync(`${repo}${dir}`, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`],
  );
// Built from parts so this file does not match itself.
const conditional = new RegExp(
  [['prefers', 'reduced', 'motion'].join('-'), 'motion-(?:reduce|safe):', ['prefers', 'Reduced', 'Motion'].join('')].join('|'),
);

describe('motion is never conditioned on the system setting', () => {
  it('reads the frozen manifest', () => {
    expect(frozen.has('apps/web/src/lib/env.ts')).toBe(true);
  });
  it('outside the frozen files nothing queries it', () => {
    const offenders = [...files('apps/web/src'), ...files('packages/ui/src'), 'apps/web/index.html'].filter(
      (f) => !frozen.has(f) && conditional.test(readFileSync(`${repo}${f}`, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });
});

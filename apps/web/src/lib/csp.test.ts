import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));
const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')) as {
  headers: { headers: { key: string; value: string }[] }[];
};
const headers = Object.fromEntries(vercel.headers.flatMap((r) => r.headers.map((h) => [h.key, h.value])));

test('CSP exists with strict script-src', () => {
  const csp = headers['Content-Security-Policy'];
  assert.ok(csp, 'CSP header missing');
  const script = csp.split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src'));
  assert.ok(script?.includes("'self'"));
  assert.ok(!script?.includes("'unsafe-inline'"));
});

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : [p];
  });

test('source has no CSP-hostile patterns', () => {
  const sources = [...files(join(root, 'src')).filter((f) => /\.(tsx?|html)$/.test(f) && !/\.test\.ts$/.test(f)), join(root, 'index.html')];
  const banned = [/dangerouslySetInnerHTML/, /<style/, /setAttribute\(\s*['"]style['"]/, /new Worker\(/];
  for (const f of sources) {
    const text = readFileSync(f, 'utf8');
    for (const re of banned) assert.ok(!re.test(text), `${f} matches ${re}`);
  }
});

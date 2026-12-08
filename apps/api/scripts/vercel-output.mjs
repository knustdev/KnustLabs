// Writes the Vercel Build Output API (v3) config next to the esbuild bundle, so
// `vercel deploy --prebuilt` works without `vercel build` (needs symlinks on Windows).
import { mkdirSync, writeFileSync } from 'node:fs';

const out = new URL('../.vercel/output/', import.meta.url);
mkdirSync(new URL('functions/api.func/', out), { recursive: true });
writeFileSync(new URL('config.json', out), JSON.stringify({ version: 3, routes: [{ src: '/(.*)', dest: '/api' }] }));
writeFileSync(
  new URL('functions/api.func/.vc-config.json', out),
  JSON.stringify({ runtime: 'nodejs22.x', handler: 'index.mjs', launcherType: 'Nodejs', shouldAddHelpers: false }),
);

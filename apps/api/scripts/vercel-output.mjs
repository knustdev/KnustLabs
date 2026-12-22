// Writes the Vercel Build Output API (v3) config next to the esbuild bundle, so
// `vercel deploy --prebuilt` works without `vercel build` (needs symlinks on Windows).
import { mkdirSync, writeFileSync } from 'node:fs';

const out = new URL('../.vercel/output/', import.meta.url);
mkdirSync(new URL('functions/api.func/', out), { recursive: true });
// Daily crons (hobby-compatible). Main recovery is opportunistic in the Stripe webhook and in POST /leads; these only sweep leftovers.
writeFileSync(
  new URL('config.json', out),
  JSON.stringify({
    version: 3,
    routes: [{ src: '/(.*)', dest: '/api' }],
    crons: [
      { path: '/internal/sales-alerts/retry', schedule: '0 12 * * *' },
      { path: '/internal/leads/retry', schedule: '30 12 * * *' },
    ],
  }),
);
writeFileSync(
  new URL('functions/api.func/.vc-config.json', out),
  JSON.stringify({ runtime: 'nodejs22.x', handler: 'index.mjs', launcherType: 'Nodejs', shouldAddHelpers: false }),
);

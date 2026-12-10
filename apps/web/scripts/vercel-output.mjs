// Builds the Vercel Build Output API (v3) from dist/ + vercel.json, so
// `vercel deploy --prebuilt` works without `vercel build` (needs symlinks on Windows).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const cfg = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const out = new URL('../.vercel/output/', import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(new URL('../dist/', import.meta.url), new URL('static/', out), { recursive: true });

const headers = Object.fromEntries(cfg.headers.flatMap((r) => r.headers.map((h) => [h.key, h.value])));
const rewrites = cfg.rewrites.map((r) => ({ src: r.source, dest: r.destination }));
const routes = [{ src: '/(.*)', headers, continue: true }, { handle: 'filesystem' }, ...rewrites];
writeFileSync(new URL('config.json', out), JSON.stringify({ version: 3, routes }));

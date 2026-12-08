// Usage: node --env-file=.env scripts/publish-setup-template.mjs "<pasta do Setup Knust>"
// Uploads the UNPERSONALIZED template bundle to the private Supabase bucket `setup-template`.
// Never commit the Setup to git: the repository is public. Owner-only tools stay out of the bundle.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createClient } from '@supabase/supabase-js';

const root = process.argv[2];
if (!root) throw new Error('pass the Setup Knust folder');
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing');

const OWNER_ONLY = new Set(['gerar-copia.mjs', 'identificar-copia.mjs', 'TITULAR.md', 'registro-copias.csv', '.copia.json']);
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (OWNER_ONLY.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else files.push({ path: relative(root, p).replaceAll('\\', '/'), data: readFileSync(p).toString('base64') });
  }
})(root);

const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const body = new Blob([JSON.stringify({ files })], { type: 'application/json' });
const { error } = await db.storage.from('setup-template').upload('template.json', body, { upsert: true });
if (error) throw new Error(`upload failed: ${error.message}`);
console.error(`published ${files.length} files`);

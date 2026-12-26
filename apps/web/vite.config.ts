import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { firstScreenMap } from './src/lib/firstScreen.ts';

// vercel.json is the single source of truth for response headers; preview applies the same CSP.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
  headers: { headers: { key: string; value: string }[] }[];
};
const previewHeaders = Object.fromEntries(
  vercel.headers.flatMap((rule) => rule.headers.map(({ key, value }) => [key, value])),
);

const API_DEV = 'http://localhost:3001';

/** Built names of the first project screens, read by public/theme-init.js (it must come before that script). */
const firstScreenPreload: Plugin = {
  name: 'first-screen-preload',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      if (!bundle) return html;
      const assets = Object.values(bundle).filter((file) => file.type === 'asset');
      const content = JSON.stringify(firstScreenMap(assets)).replace(/"/g, '&quot;');
      return html.replace('<script src="/theme-init.js">', `<meta name="first-screen" content="${content}" />\n    $&`);
    },
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), firstScreenPreload],
  // Dev: the checkout API runs on :3001 (npm run dev:api); same-origin fetch avoids CORS and needs no .env edit.
  server: { proxy: { '/checkout/sessions': API_DEV, '/account/claim': API_DEV, '/me/': API_DEV, '/billing/': API_DEV, '/leads': API_DEV } },
  preview: { headers: previewHeaders },
  build: {
    // ponytail: the 3D chunk (three) is lazy-loaded, so it does not block first paint; raise the limit to silence the warning. Revisit if the main chunk grows.
    chunkSizeWarningLimit: 800,
  },
});

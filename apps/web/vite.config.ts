import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// vercel.json is the single source of truth for response headers; preview applies the same CSP.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
  headers: { headers: { key: string; value: string }[] }[];
};
const previewHeaders = Object.fromEntries(
  vercel.headers.flatMap((rule) => rule.headers.map(({ key, value }) => [key, value])),
);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Dev: the checkout API runs on :3001 (npm run dev:api); same-origin fetch avoids CORS and needs no .env edit.
  server: { proxy: { '/checkout/sessions': 'http://localhost:3001', '/account/claim': 'http://localhost:3001', '/me/entitlement': 'http://localhost:3001', '/billing/portal': 'http://localhost:3001', '/me/download': 'http://localhost:3001', '/me/downloads': 'http://localhost:3001', '/me/payments': 'http://localhost:3001', '/me/license': 'http://localhost:3001' } },
  preview: { headers: previewHeaders },
  build: {
    // ponytail: the 3D chunk (three) is lazy-loaded, so it does not block first paint; raise the limit to silence the warning. Revisit if the main chunk grows.
    chunkSizeWarningLimit: 800,
  },
});

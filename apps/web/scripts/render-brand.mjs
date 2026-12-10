// Rasterizes the logo into apple-touch-icon.png and og.png (run once: node scripts/render-brand.mjs).
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const b64 = (f) => `data:font/woff2;base64,${readFileSync(new URL(`../public/fonts/${f}`, import.meta.url)).toString('base64')}`;

const out = (f) => fileURLToPath(new URL(`../public/${f}`, import.meta.url));
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#721c2d"/><rect x="17" y="14" width="8" height="36" fill="#fff"/><path d="M27 32 45 15M27 32 45 49" stroke="#fff" stroke-width="8" fill="none"/><rect x="25" y="28" width="8" height="8" fill="#0a0a0a"/></svg>`;
const fonts = `@font-face{font-family:S;src:url('${b64('source-serif-4-var-latin.woff2')}');font-weight:200 900}@font-face{font-family:H;src:url('${b64('hanken-grotesk-var-latin.woff2')}');font-weight:100 900}`;

const browser = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch());
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });

await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(`<body style="margin:0;background:#fff">${mark.replace('<svg ', '<svg width="180" height="180" ')}</body>`);
await page.screenshot({ path: out('apple-touch-icon.png') });

await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(`<style>${fonts}body{margin:0;width:1200px;height:630px;background:#fff;display:flex;flex-direction:column;justify-content:center;padding:0 96px;box-sizing:border-box;border-left:16px solid #721c2d;font-family:H}
h1{font:600 84px/1.05 S;letter-spacing:-.015em;margin:40px 0 0;color:#171717}p{font:450 32px/1.4 H;color:#65615f;margin:20px 0 0}</style>
${mark.replace('<svg ', '<svg width="112" height="112" ')}<h1>Knust Labs</h1><p>Seu ambiente de desenvolvimento com IA, organizado.</p>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out('og.png') });
await browser.close();

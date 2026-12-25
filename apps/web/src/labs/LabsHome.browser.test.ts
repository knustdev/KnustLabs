import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { build, preview, type PreviewServer } from 'vite';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

const WIDTHS = [390, 768, 1024, 1440] as const;
const CSP_LOG = '__cspViolations';

// Opt in with KNUST_BROWSER_TEST=1. Uses the installed Edge (channel msedge) over vite preview.
describe.runIf(process.env.KNUST_BROWSER_TEST === '1')('Labs home in Edge', () => {
  let fixtureDir: string | undefined;
  let server: PreviewServer | undefined;
  let browser: Browser | undefined;
  let origin = '';
  let csp = '';

  beforeAll(async () => {
    fixtureDir = await mkdtemp(join(tmpdir(), 'knust-labs-home-'));
    const config = {
      root: fileURLToPath(new URL('../../', import.meta.url)),
      mode: 'production',
      logLevel: 'error' as const,
      build: { outDir: join(fixtureDir, 'dist'), emptyOutDir: true },
    };
    await build(config);
    server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0, open: false } });
    const address = server.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('Vite preview did not open a TCP port');
    origin = `http://127.0.0.1:${address.port}`;

    // vite preview does not send headers; apply the production CSP from vercel.json to the document.
    const vercel = JSON.parse(await readFile(fileURLToPath(new URL('../../vercel.json', import.meta.url)), 'utf8')) as {
      headers: { source: string; headers: { key: string; value: string }[] }[];
    };
    csp = vercel.headers
      .find((h) => h.source === '/(.*)')!
      .headers.find((h) => h.key === 'Content-Security-Policy')!.value;

    browser = await chromium.launch({
      channel: 'msedge',
      headless: true,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
  }, 60000);

  afterAll(async () => {
    try {
      await browser?.close();
    } finally {
      await server?.close();
      if (fixtureDir) await rm(fixtureDir, { recursive: true, force: true });
    }
  });

  async function openHome(viewport: { width: number; height: number }, reducedMotion: 'reduce' | 'no-preference', waitUntil: 'load' | 'networkidle' = 'networkidle') {
    const context: BrowserContext = await browser!.newContext({ viewport, reducedMotion });
    await context.route('**/*', async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const response = await route.fetch();
      await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': csp } });
    });
    await context.addInitScript(`
      window.${CSP_LOG} = [];
      document.addEventListener('securitypolicyviolation', (e) => window.${CSP_LOG}.push(e.violatedDirective));
    `);
    const page: Page = await context.newPage();
    await page.goto(`${origin}/`, { waitUntil });
    return { context, page };
  }

  const count = (page: Page, selector: string) => page.locator(selector).count();

  const cspViolations = (page: Page) =>
    page.evaluate((key) => (window as unknown as Record<string, string[]>)[key] ?? [], CSP_LOG);

  test.each(WIDTHS)('no horizontal overflow at %i px', async (width) => {
    const { context, page } = await openHome({ width, height: 900 }, 'no-preference');
    try {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    } finally {
      await context.close();
    }
  });

  test('Tab ends the opening', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
    try {
      expect(await count(page, '.lb-opening')).toBe(1);
      await page.keyboard.press('Tab');
      await page.waitForSelector('.lb-opening', { state: 'detached', timeout: 5000 });
    } finally {
      await context.close();
    }
  });

  test('reduced motion never mounts the WebGL canvas', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'reduce');
    try {
      await page.waitForTimeout(2000);
      expect(await count(page, '.lb-story-stage canvas')).toBe(0);
      expect(await page.locator('.lb-poster').isVisible()).toBe(true);
    } finally {
      await context.close();
    }
  });

  test('zero CSP violations with motion, hover and keyboard', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
    try {
      await page.waitForSelector('.lb-story-stage[data-running="true"]', { timeout: 15000 });
      await page.locator('.lb-card').first().hover();
      await page.keyboard.press('Tab');
      expect(await cspViolations(page)).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test('losing the WebGL context falls back to the poster', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
    try {
      await page.waitForSelector('.lb-story-stage[data-running="true"]', { timeout: 15000 });
      await page.evaluate(() => {
        const canvas = document.querySelector<HTMLCanvasElement>('.lb-story-stage canvas')!;
        const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
      });
      await page.waitForSelector('.lb-story-stage[data-running="true"]', { state: 'detached', timeout: 5000 });
      expect(await page.locator('.lb-poster').isVisible()).toBe(true);
    } finally {
      await context.close();
    }
  });

  test('the header section mark follows route and scroll', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'reduce');
    const current = page.locator('.lb-nav [aria-current="location"]');
    const scrollTo = (id: string) => page.evaluate((el) => document.getElementById(el)!.scrollIntoView({ behavior: 'instant' }), id);
    const scrollTop = () => page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    try {
      await page.locator('.lb-nav a[href="/contato"]').click();
      await page.waitForURL('**/contato');
      await page.locator('.lb-header .lb-brand').click();
      await page.locator('#servicos').waitFor();
      await scrollTo('servicos');
      await expect.poll(() => current.textContent()).toBe('Serviços');
      await scrollTop();
      await expect.poll(() => current.count()).toBe(0);
      for (const id of ['perguntas', 'comecar']) {
        await scrollTo('servicos');
        await expect.poll(() => current.count()).toBe(1);
        await scrollTo(id);
        await expect.poll(() => current.count()).toBe(0);
      }

      await page.goto(`${origin}/#servicos`, { waitUntil: 'networkidle' });
      await expect.poll(() => current.textContent()).toBe('Serviços');
      await page.locator('.lb-nav a[href="/contato"]').click();
      await page.waitForURL('**/contato');
      await expect.poll(() => current.count()).toBe(0);
    } finally {
      await context.close();
    }
  });

  test('a click on the hidden call to action only ends the opening', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference', 'load');
    try {
      await page.locator('.lb-story[data-opening="true"]').waitFor();
      const box = (await page.locator('.lb-story .lb-actions a[href="/contato"]').boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForSelector('.lb-opening', { state: 'detached', timeout: 1000 });
      expect(new URL(page.url()).pathname).toBe('/');
    } finally {
      await context.close();
    }
  });

  test.each([
    [390, 844],
    [768, 900],
    [844, 390],
  ])('the pause control never covers story text at %i x %i', async (width, height) => {
    const { context, page } = await openHome({ width, height }, 'no-preference');
    try {
      await page.keyboard.press('Shift');
      await page.waitForSelector('.lb-story-stage[data-running="true"]', { timeout: 15000 });
      const end = await page.evaluate(() => document.querySelector<HTMLElement>('.lb-story')!.offsetHeight);
      const covered: string[] = [];
      for (let y = 0; y < end; y += 40) {
        covered.push(
          ...(await page.evaluate((top) => {
            window.scrollTo({ top, behavior: 'instant' });
            const b = document.querySelector('.lb-story-controls button')!.getBoundingClientRect();
            const walker = document.createTreeWalker(document.querySelector('.lb-story-copy')!, NodeFilter.SHOW_TEXT);
            const hits: string[] = [];
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
              const range = document.createRange();
              range.selectNodeContents(node);
              for (const r of range.getClientRects()) {
                if (r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) {
                  hits.push(`${top}: ${node.textContent}`);
                }
              }
            }
            return hits;
          }, y)),
        );
      }
      expect(covered).toEqual([]);
    } finally {
      await context.close();
    }
  });
});

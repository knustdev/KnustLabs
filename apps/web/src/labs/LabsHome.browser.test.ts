import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { build, preview, type PreviewServer } from 'vite';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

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

  const cspViolations = (page: Page) =>
    page.evaluate((key) => (window as unknown as Record<string, string[]>)[key] ?? [], CSP_LOG);

  test.each([
    [390, 844],
    [844, 390],
    [768, 900],
    [1440, 900],
  ])('no horizontal overflow at %i x %i', async (width, height) => {
    const { context, page } = await openHome({ width, height }, 'no-preference');
    try {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    } finally {
      await context.close();
    }
  }, 30000);

  const inner = ['/servicos/automatizacao-de-processos', '/projetos/notascan', '/contato'];
  test.each(
    inner.flatMap((path) => [[path, 390, 844], [path, 844, 390], [path, 768, 900], [path, 1440, 900]] as const),
  )('%s fits %i x %i with one backdrop canvas, 44px targets and no CSP violation', async (path, width, height) => {
    const { context, page } = await openHome({ width, height }, 'no-preference');
    try {
      await page.goto(`${origin}${path}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('main .lb-backdrop canvas', { timeout: 15000 });
      expect(await page.locator('main canvas').count()).toBe(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('main a.lb-btn, main a.lb-chip, main .lb-contact a.ui-link, main .lb-contact-consent label, main button, main select, main input:not([type="checkbox"]):not([name="website"])')]
          .filter((el) => el.getBoundingClientRect().height < 44)
          .map((el) => el.outerHTML.slice(0, 80)),
      );
      expect(small).toEqual([]);
      expect(await cspViolations(page)).toEqual([]);
    } finally {
      await context.close();
    }
  }, 30000);

  const stage = '.lb-story-stage[data-running="true"]';

  test.each([
    [390, 844],
    [844, 390],
    [768, 900],
    [1440, 900],
  ])('the lid follows the scroll and the whole notebook stays in frame at %i x %i', async (width, height) => {
    const { context, page } = await openHome({ width, height }, 'reduce');
    const data = () => page.locator(stage).evaluate((el) => ({ ...(el as HTMLElement).dataset }));
    const lid = async () => Number((await data()).lid);
    const scrollTo = (id: string) =>
      page.evaluate((target) => document.getElementById(target)!.scrollIntoView({ block: 'center', behavior: 'instant' }), id);
    const inFrame = async () => {
      const [x0, y0, x1, y1] = (await data()).frame!.split(',').map(Number) as [number, number, number, number];
      expect(Math.min(x0, y0)).toBeGreaterThanOrEqual(-1);
      expect(Math.max(x1, y1)).toBeLessThanOrEqual(1);
    };
    try {
      await page.waitForSelector(stage, { timeout: 15000 });
      // The entrance rests at a quarter of the way open.
      await expect.poll(lid, { timeout: 15000 }).toBeGreaterThanOrEqual(27);
      let closed = 0;
      await expect
        .poll(async () => closed === (closed = await lid()), { timeout: 15000, interval: 700 })
        .toBe(true);
      expect(closed).toBeLessThan(70);
      await inFrame();
      const before = (await data()).screen;
      await expect.poll(async () => (await data()).screen, { timeout: 15000 }).not.toBe(before);
      await scrollTo('lb-chapter-problema');
      await expect.poll(lid, { timeout: 15000 }).toBeGreaterThan(100);
      await inFrame();
      await scrollTo('lb-chapter-automacao');
      await expect.poll(async () => Number((await data()).lid), { timeout: 15000 }).toBeGreaterThan(105);
      await page.waitForTimeout(1500);
      await inFrame();
      await scrollTo('lb-chapter-resultado');
      await expect.poll(lid, { timeout: 15000 }).toBeGreaterThan(105);
      await inFrame();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await expect.poll(lid, { timeout: 15000 }).toBeLessThanOrEqual(closed + 2);
    } finally {
      await context.close();
    }
  }, 90000);

  test.each(['reduce', 'no-preference'] as const)('motion runs with the system setting on %s', async (setting) => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, setting, 'load');
    try {
      await page.waitForSelector('.lb-story-stage[data-running="true"] canvas', { timeout: 15000 });
      const reveal = page.locator('#servicos [data-reveal]').first();
      expect(await reveal.evaluate((el) => getComputedStyle(el).opacity)).toBe('0');
      expect(await reveal.evaluate((el) => getComputedStyle(el).transitionDuration)).not.toMatch(/^0s/);
      await reveal.scrollIntoViewIfNeeded();
      // Software WebGL can stretch the 560ms transition well past the default poll window.
      await expect.poll(() => reveal.evaluate((el) => getComputedStyle(el).opacity), { timeout: 10000 }).toBe('1');
    } finally {
      await context.close();
    }
  }, 30000);

  test('pausing keeps every text visible and survives a reload', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'reduce');
    const hidden = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('[data-reveal], [data-enter]')].filter((el) => getComputedStyle(el).opacity !== '1').length,
      );
    try {
      await page.locator('.lb-footer').getByRole('button', { name: 'Pausar animação' }).click();
      expect(await hidden()).toBe(0);
      expect(await page.locator('.lb-story-still').isVisible()).toBe(true);
      const paused = () => page.evaluate(() => [document.documentElement.dataset.motion, getComputedStyle(document.querySelector('.lb-nav-ind')!, '::before').transitionDuration]);
      expect(await paused()).toEqual(['paused', '0.001s']);
      await page.reload({ waitUntil: 'networkidle' });
      expect(await hidden()).toBe(0);
      // A visit that starts paused still shows the flow as a still frame, not an empty stage. The reload restores the
      // footer position at its own pace and the stage only loads on screen, so keep asking for the top.
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              window.scrollTo({ top: 0, behavior: 'instant' });
              return !!document.querySelector('.lb-story-stage[data-running="true"] canvas');
            }),
          { timeout: 15000, interval: 500 },
        )
        .toBe(true);
      const canvas = page.locator('.lb-story-stage canvas');
      // Page clip, so the same area can be captured with the canvas hidden.
      const clip = (await canvas.boundingBox())!;
      const drawn = await page.screenshot({ clip });
      await canvas.evaluate((el) => ((el as HTMLElement).style.visibility = 'hidden'));
      expect(drawn.equals(await page.screenshot({ clip }))).toBe(false);
      await canvas.evaluate((el) => ((el as HTMLElement).style.visibility = ''));
      await page.locator('.lb-footer').getByRole('button', { name: 'Retomar animação' }).click();
      expect(await page.evaluate(() => document.documentElement.dataset.motion)).toBeUndefined();
    } finally {
      await context.close();
    }
  }, 60000);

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
  }, 30000);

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
  }, 30000);

  test('the header section mark follows route and scroll', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'reduce');
    const current = page.locator('.lb-nav [aria-current="location"]');
    const scrollTo = (id: string) => page.evaluate((el) => document.getElementById(el)!.scrollIntoView({ behavior: 'instant' }), id);
    const scrollTop = () => page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    // Software WebGL delays the scroll observers well past the 1 s default.
    const slow = { timeout: 10000 };
    try {
      await page.locator('.lb-nav a[href="/contato"]').click();
      await page.waitForURL('**/contato');
      await page.locator('.lb-header .lb-brand').click();
      await page.locator('#servicos').waitFor();
      await scrollTo('servicos');
      await expect.poll(() => current.textContent(), slow).toBe('Serviços');
      await scrollTop();
      await expect.poll(() => current.count(), slow).toBe(0);
      for (const id of ['perguntas', 'comecar']) {
        await scrollTo('servicos');
        await expect.poll(() => current.count(), slow).toBe(1);
        await scrollTo(id);
        await expect.poll(() => current.count(), slow).toBe(0);
      }

      await page.goto(`${origin}/#servicos`, { waitUntil: 'networkidle' });
      await expect.poll(() => current.textContent(), slow).toBe('Serviços');
      await page.locator('.lb-nav a[href="/contato"]').click();
      await page.waitForURL('**/contato');
      await expect.poll(() => current.count(), slow).toBe(0);
    } finally {
      await context.close();
    }
  }, 60000);

  test.each([
    [390, 844],
    [768, 900],
    [844, 390],
  ])('the pause control never covers story text at %i x %i', async (width, height) => {
    const { context, page } = await openHome({ width, height }, 'no-preference');
    try {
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
  }, 60000);
});

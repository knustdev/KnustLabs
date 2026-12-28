import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type BrowserContext, type ElementHandle, type Page } from 'playwright';
import { build, preview, type PreviewServer } from 'vite';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

const CSP_LOG = '__cspViolations';

// Opt in with KNUST_BROWSER_TEST=1. Uses the installed Edge (channel msedge) over vite preview.
describe.runIf(process.env.KNUST_BROWSER_TEST === '1')('Labs home in Edge', () => {
  let fixtureDir: string | undefined;
  let server: PreviewServer | undefined;
  let browser: Browser | undefined;
  /** A context that still has to answer the cookie banner; `browser.newContext` answers it beforehand. */
  let firstVisit: Browser['newContext'];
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
    // The other tests are not about cookies: seed a choice so the banner never intercepts their clicks.
    firstVisit = browser.newContext.bind(browser);
    browser.newContext = async (options) => {
      const context = await firstVisit(options);
      await context.addInitScript("localStorage.setItem('knust-cookie-consent-v1', 'rejected')");
      return context;
    };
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

  const legal = ['/termos', '/privacidade', '/cancelamento', '/reembolso'];
  const inner = ['/servicos/automatizacao-de-processos', '/servicos/agentes-de-ia', '/servicos/desenvolvimento-de-software', '/projetos/conciliadorzero', '/servicos/desenvolvimento-web', '/servicos/integracoes-e-apis', '/projetos/notascan', '/projetos/xtconta', '/projetos/knust-ai-setup', '/contato'];
  test.each(
    inner.flatMap((path) => [[path, 390, 844], [path, 844, 390], [path, 768, 900], [path, 1440, 900]] as const),
  )('%s fits %i x %i with one window-sized backdrop canvas, 44px targets and no CSP violation', async (path, width, height) => {
    const { context, page } = await openHome({ width, height }, 'no-preference');
    try {
      await page.goto(`${origin}${path}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('.lb-site-backdrop canvas', { timeout: 15000 });
      expect(await page.locator('.lb-site-backdrop canvas').count()).toBe(1);
      expect(await page.locator('main canvas').count()).toBe(0);
      expect(await page.locator('.lb-site-backdrop canvas').evaluate((el) => (el as HTMLCanvasElement).width)).toBe(Math.round(width * 0.5));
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

  test('no Labs route links to /setup, and /#faq stays on the home', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
    try {
      for (const path of ['/#faq', ...inner, ...legal, '/nao-existe']) {
        await page.goto(`${origin}${path}`, { waitUntil: 'networkidle' });
        await page.waitForSelector('.labs-home > main h1');
        expect(await page.evaluate(() => location.pathname + location.hash), path).toBe(path);
        expect(await page.locator('.lb-header .lb-brand').count(), path).toBe(1);
        const toSetup = await page.locator('a[href]').evaluateAll((els) => els.map((el) => new URL((el as HTMLAnchorElement).href).pathname).filter((p) => p === '/setup' || p.startsWith('/setup/')));
        expect(toSetup, path).toEqual([]);
      }
    } finally {
      await context.close();
    }
  }, 120000);

  test.each(['/', '/contato', '/servicos/agentes-de-ia', '/servicos/desenvolvimento-web', '/projetos/notascan', '/nao-existe', ...legal])(
    '%s is light, with readable text and visible field edges',
    async (path) => {
      const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
      try {
        await page.goto(`${origin}${path}`, { waitUntil: 'networkidle' });
        const result = await page.evaluate(() => {
          type Rgba = [number, number, number, number];
          const parse = (value: string): Rgba => {
            const n = value.match(/[\d.]+/g)!.map(Number);
            // color(srgb r g b / a), as color-mix() computes, uses 0 to 1.
            const k = value.startsWith('color(') ? 255 : 1;
            return [n[0]! * k, n[1]! * k, n[2]! * k, n[3] ?? 1];
          };
          const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map((i) => top[i]! * top[3] + under[i]! * (1 - top[3])).concat(1) as Rgba;
          const lum = (c: Rgba) => {
            const [r, g, b] = c.slice(0, 3).map((v) => (v! / 255 <= 0.03928 ? v! / 255 / 12.92 : ((v! / 255 + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
          };
          const ratio = (a: Rgba, b: Rgba) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
          const root = getComputedStyle(document.documentElement);
          const page = parse(root.backgroundColor);
          /** Solid colors only, composited from the page down to the element. */
          const behind = (el: Element | null): Rgba => (el && el !== document.documentElement ? over(parse(getComputedStyle(el).backgroundColor), behind(el.parentElement)) : page);
          const low: string[] = [];
          for (const el of document.querySelectorAll<HTMLElement>('body *')) {
            if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
            if (!el.checkVisibility({ visibilityProperty: true }) || el.closest('[aria-hidden="true"], [inert], option, .lb-hp')) continue;
            const got = ratio(over(parse(getComputedStyle(el).color), behind(el)), behind(el));
            if (got < 4.5) low.push(`${got.toFixed(2)} ${el.outerHTML.slice(0, 80)}`);
          }
          const edges = [...document.querySelectorAll<HTMLElement>('main .ui-input')].map((el) => ratio(parse(getComputedStyle(el).borderTopColor), behind(el.parentElement)));
          return { light: lum(page), low, edges, theme: document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content };
        });
        expect(result.light).toBeGreaterThan(0.9);
        expect(result.low).toEqual([]);
        for (const edge of result.edges) expect(edge).toBeGreaterThanOrEqual(3);
        expect(result.theme.toLowerCase()).toMatch(/^#(fff|ffffff)$/);
        expect(await cspViolations(page)).toEqual([]);
      } finally {
        await context.close();
      }
    },
    60000,
  );

  test.each([
    [390, 844],
    [844, 390],
    [768, 900],
    [1440, 900],
  ])('the project tabs work by keyboard and load only the screens on stage at %i x %i', async (width, height) => {
    const { context, page } = await openHome({ width, height }, 'no-preference');
    const requested: string[] = [];
    page.on('request', (r) => r.resourceType() === 'image' && requested.push(r.url()));
    try {
      const tabs = page.getByRole('tab');
      const selected = () => page.locator('[role="tab"][aria-selected="true"]').textContent();
      await page.locator('#projetos').scrollIntoViewIfNeeded();
      await tabs.first().focus();
      expect(requested.filter((url) => /previa|login-|painel|upload/.test(url))).toEqual([]);
      await page.keyboard.press('ArrowRight');
      expect(await selected()).toBe('NotaScan');
      await expect.poll(() => requested.some((url) => /login-/.test(url))).toBe(true);
      expect(requested.filter((url) => /previa|upload/.test(url))).toEqual([]);
      await page.keyboard.press('End');
      expect(await selected()).toBe('Automação para a Domínio Web');
      expect(await page.locator('[role="tabpanel"]:visible img').count()).toBe(0);
      await page.keyboard.press('Home');
      expect(await selected()).toBe('Knust AI Setup');
      await page.keyboard.press('ArrowLeft');
      expect(await selected()).toBe('Automação para a Domínio Web');
      await tabs.nth(2).click();
      expect(await page.locator('[role="tabpanel"]:visible').count()).toBe(1);
      await expect.poll(() => page.locator('[role="tabpanel"]:visible img').evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      const small = await page.locator('#projetos button').evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().height < 44).length);
      expect(small).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      expect(await cspViolations(page)).toEqual([]);
    } finally {
      await context.close();
    }
  }, 30000);

  const stage = '.lb-nb-stage[data-running="true"]';
  const data = (page: Page) => page.locator('.lb-nb-stage').evaluate((el) => ({ ...(el as HTMLElement).dataset }));
  const lid = async (page: Page) => Number((await data(page)).lid);
  const frames = async (page: Page) => Number((await data(page)).frames);
  /** Frames drawn over a short window, after letting any frame already scheduled land. */
  const drawnWhileWaiting = async (page: Page) => {
    await page.waitForTimeout(500);
    const before = await frames(page);
    await page.waitForTimeout(1200);
    return (await frames(page)) - before;
  };

  test.each([
    [390, 844],
    [844, 390],
    [768, 900],
    [1440, 900],
  ])('the lid opens by itself on load and scrolling does not move it at %i x %i', async (width, height) => {
    const { context, page } = await openHome({ width, height }, 'reduce');
    try {
      await page.waitForSelector(stage, { timeout: 15000 });
      // On portrait the box sits under the buttons: it only runs once on screen.
      await page.locator('.lb-nb-stage').scrollIntoViewIfNeeded();
      await expect.poll(() => lid(page), { timeout: 20000 }).toBe(110);
      // The pending pile gives way to the first slide, which ends solved.
      await expect.poll(async () => (await data(page)).scene, { timeout: 15000 }).not.toBe('0');
      for (const y of [200, 0, 400]) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
        await page.waitForTimeout(200);
        expect(await lid(page)).toBe(110);
      }
    } finally {
      await context.close();
    }
  }, 60000);

  const active = (page: Page) => page.locator('.lb-track').getAttribute('data-index');
  /** Scrolls the carousel into view without leaving a mouse over it or a keyboard focus in it. */
  const toCarousel = (page: Page) => page.locator('.lb-slides').scrollIntoViewIfNeeded();

  test.each([
    [390, 844],
    [1440, 900],
  ])('the slides drive the notebook, which rests without frames once solved, at %i x %i', async (width, height) => {
    const { context, page } = await openHome({ width, height }, 'no-preference');
    try {
      await page.waitForSelector(stage, { timeout: 15000 });
      await page.locator('.lb-nb-stage').scrollIntoViewIfNeeded();
      await expect.poll(() => lid(page), { timeout: 20000 }).toBe(110);
      for (const slide of [1, 2, 3, 0]) {
        await page.locator('.lb-dot').nth(slide).click();
        await page.locator('.lb-nb-stage').scrollIntoViewIfNeeded();
        expect(await active(page)).toBe(String(slide));
        await expect.poll(async () => (await data(page)).scene, { timeout: 15000 }).toBe(String(slide + 1));
        expect(await page.locator('.lb-slide:not([inert])').getAttribute('aria-label')).toBe(`${slide + 1} de 4`);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      }
      const small = await page.locator('.lb-carousel button').evaluateAll((els) =>
        els.map((el) => el.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 44).length,
      );
      expect(small).toBe(0);
      await expect.poll(async () => (await data(page)).k, { timeout: 20000 }).toBe('1.00');
      await page.locator('.lb-carousel-pause').click();
      await expect.poll(() => drawnWhileWaiting(page), { timeout: 30000 }).toBe(0);
      expect(await cspViolations(page)).toEqual([]);
    } finally {
      await context.close();
    }
  }, 90000);

  test('headline, notebook and carousel fit a 1440 x 900 screen', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
    try {
      const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
      const bar = await box('.lb-carousel-bar');
      expect(bar.y + bar.height).toBeLessThanOrEqual(900);
      expect((await box('.lb-story h1')).y).toBeGreaterThanOrEqual(0);
      expect((await box('.lb-nb-stage')).height).toBeGreaterThanOrEqual(300);
    } finally {
      await context.close();
    }
  }, 60000);

  test('slides advance alone, and hover, keyboard focus, a hidden tab and the pause button hold them', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
    const still = async () => {
      const before = await active(page);
      await page.waitForTimeout(7000);
      expect(await active(page)).toBe(before);
    };
    try {
      await toCarousel(page);
      await expect.poll(() => active(page), { timeout: 12000 }).toBe('1');
      await page.locator('.lb-slides').hover();
      await still();
      await page.mouse.move(0, 0);
      await page.locator('.lb-dot').first().focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('End');
      expect(await active(page)).toBe('3');
      await page.keyboard.press('ArrowRight');
      expect(await active(page)).toBe('0');
      await still();
      await page.evaluate(() => (document.activeElement as HTMLElement).blur());
      const setHidden = (hidden: boolean) =>
        page.evaluate((value) => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
          document.dispatchEvent(new Event('visibilitychange'));
        }, hidden);
      await setHidden(true);
      await still();
      await setHidden(false);
      await page.locator('.lb-carousel-pause').click();
      await page.mouse.move(0, 0);
      await page.evaluate(() => (document.activeElement as HTMLElement).blur());
      await still();
    } finally {
      await context.close();
    }
  }, 90000);

  test('a finger drag moves one slide on a phone', async () => {
    const { context, page } = await openHome({ width: 390, height: 844 }, 'no-preference');
    try {
      await toCarousel(page);
      const drag = async (from: number, to: number) => {
        const slides = page.locator('.lb-slides');
        const init = { pointerType: 'touch', isPrimary: true, pointerId: 7, clientY: 10 };
        await slides.dispatchEvent('pointerdown', { ...init, clientX: from });
        await slides.dispatchEvent('pointermove', { ...init, clientX: to });
        await slides.dispatchEvent('pointerup', { ...init, clientX: to });
      };
      await drag(300, 100);
      expect(await active(page)).toBe('1');
      await drag(100, 300);
      expect(await active(page)).toBe('0');
      await drag(200, 190);
      expect(await active(page)).toBe('0');
      expect(await cspViolations(page)).toEqual([]);
    } finally {
      await context.close();
    }
  }, 60000);

  test('the hours calculator answers without any CSP violation', async () => {
    const { context, page } = await openHome({ width: 390, height: 844 }, 'no-preference');
    try {
      const field = page.getByLabel('Horas por semana em tarefa repetida');
      const out = page.locator('#horas output');
      await field.fill('10');
      await expect.poll(() => out.textContent()).toContain('520');
      await field.fill('200');
      await expect.poll(() => out.textContent()).toBe('Informe um número maior que 0, até 168.');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      expect(await cspViolations(page)).toEqual([]);
    } finally {
      await context.close();
    }
  }, 60000);

  test('no frames are drawn off screen or on a hidden tab', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
    try {
      await page.waitForSelector(stage, { timeout: 15000 });
      await expect.poll(() => lid(page), { timeout: 20000 }).toBe(110);
      // Changes the slide from script, so neither the page scroll nor the focus moves.
      const next = () => page.evaluate(() => document.querySelector<HTMLElement>('[data-carousel-next]')!.click());
      await page.evaluate(() => document.getElementById('perguntas')!.scrollIntoView({ behavior: 'instant' }));
      await next();
      expect(await drawnWhileWaiting(page)).toBe(0);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      const setHidden = (hidden: boolean) =>
        page.evaluate((value) => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
          document.dispatchEvent(new Event('visibilitychange'));
        }, hidden);
      await setHidden(true);
      await next();
      expect(await drawnWhileWaiting(page)).toBe(0);
      await setHidden(false);
      await next();
      const shown = await frames(page);
      await expect.poll(() => frames(page), { timeout: 10000 }).toBeGreaterThan(shown);
    } finally {
      await context.close();
    }
  }, 60000);

  test('other routes have no notebook, and coming back draws it again', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
    try {
      await page.waitForSelector(stage, { timeout: 15000 });
      await page.locator('.lb-nav a[href="/contato"]').click();
      await page.waitForURL('**/contato');
      // Software WebGL can hold the main thread past the default poll window while the route swaps.
      await expect.poll(() => page.locator('.lb-nb, .lb-nb-stage canvas').count(), { timeout: 15000 }).toBe(0);
      await page.locator('.lb-header .lb-brand').click();
      await page.waitForSelector(`${stage} canvas`, { timeout: 30000 });
      expect(await page.locator('.lb-nb-stage canvas').count()).toBe(1);
    } finally {
      await context.close();
    }
  }, 60000);

  test.each(['reduce', 'no-preference'] as const)('motion runs with the system setting on %s', async (setting) => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, setting, 'load');
    try {
      await page.waitForSelector(`${stage} canvas`, { timeout: 15000 });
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

  test('pausing keeps every text visible, freezes an open notebook and survives a reload', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'reduce');
    const hidden = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('[data-reveal], [data-enter]')].filter((el) => getComputedStyle(el).opacity !== '1').length,
      );
    try {
      await page.waitForSelector(stage, { timeout: 15000 });
      await page.locator('.lb-footer').getByRole('button', { name: 'Pausar animação' }).click();
      expect(await hidden()).toBe(0);
      expect(await lid(page)).toBe(110);
      const paused = () => page.evaluate(() => [document.documentElement.dataset.motion, getComputedStyle(document.querySelector('.lb-nav-ind')!, '::before').transitionDuration]);
      expect(await paused()).toEqual(['paused', '0.001s']);
      await page.reload({ waitUntil: 'networkidle' });
      expect(await hidden()).toBe(0);
      // A visit that starts paused still shows the open notebook with its screen filled. The reload restores the
      // footer position at its own pace and the scene only draws on screen, so keep asking for the top.
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              window.scrollTo({ top: 0, behavior: 'instant' });
              return !!document.querySelector('.lb-nb-stage[data-running="true"] canvas');
            }),
          { timeout: 15000, interval: 500 },
        )
        .toBe(true);
      expect(await lid(page)).toBe(110);
      expect((await data(page)).scene).toBe('1');
      expect(await drawnWhileWaiting(page)).toBe(0);
      const canvas = page.locator('.lb-nb-stage canvas');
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

  test('zero CSP violations with motion, pointer, hover and keyboard', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
    try {
      await page.waitForSelector(stage, { timeout: 15000 });
      const box = (await page.locator('.lb-nb-stage').boundingBox())!;
      // On wide screens the box bleeds past the window: keep the pointer inside it.
      await page.mouse.move(Math.min(box.x + box.width, 1439), box.y + box.height / 2);
      await expect.poll(async () => Number((await data(page)).yaw), { timeout: 15000 }).toBeGreaterThan(0.02);
      await page.locator('.lb-card').first().hover();
      await page.keyboard.press('Tab');
      expect(await cspViolations(page)).toEqual([]);
    } finally {
      await context.close();
    }
  }, 30000);

  const still = '.lb-nb-stage img.lb-nb-still';
  const stillLoaded = (page: Page) =>
    page.locator(still).evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0);

  test('losing the WebGL context falls back to the still image', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
    try {
      await page.waitForSelector(stage, { timeout: 15000 });
      expect(await page.locator(still).count()).toBe(0);
      await page.evaluate(() => {
        const canvas = document.querySelector<HTMLCanvasElement>('.lb-nb-stage canvas')!;
        const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
      });
      await page.waitForSelector(still, { timeout: 5000 });
      await expect.poll(() => stillLoaded(page)).toBe(true);
      expect(await page.locator('.lb-nb-stage canvas').count()).toBe(0);
    } finally {
      await context.close();
    }
  }, 30000);

  test.each(['model error', 'no WebGL'] as const)('shows the still image on %s', async (failure) => {
    const { context, page } = await openHome({ width: 390, height: 844 }, 'no-preference');
    try {
      if (failure === 'model error') await page.route('**/models/notebook.glb', (route) => route.fulfill({ status: 500 }));
      else await page.addInitScript('HTMLCanvasElement.prototype.getContext = () => null;');
      await page.reload({ waitUntil: 'networkidle' });
      await page.locator('.lb-nb-stage').scrollIntoViewIfNeeded();
      await page.waitForSelector(still, { timeout: 15000 });
      await expect.poll(() => stillLoaded(page)).toBe(true);
      expect(await page.locator('.lb-nb-stage canvas').count()).toBe(0);
      expect(await cspViolations(page)).toEqual([]);
    } finally {
      await context.close();
    }
  }, 30000);

  // Regression: a pointermove landing between the idle timeout and its frame used to start a second loop.
  test('pointer moves with pauses keep one frame loop, and none survives leaving the home', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
    try {
      await page.waitForSelector(stage, { timeout: 15000 });
      await expect.poll(() => lid(page), { timeout: 20000 }).toBe(110);
      // Lands a pointer move right after the idle timer fires and before its frame, the window where a second loop
      // used to be born. Five hits: up to 32 loops on the old scheduler.
      await page.evaluate(() => {
        const original = window.setTimeout.bind(window);
        let hits = 5;
        window.setTimeout = ((handler: () => void, ms?: number) =>
          original(() => {
            handler();
            if (ms === 100 && hits > 0) {
              hits--;
              window.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: 900, clientY: 300 }));
            }
          }, ms)) as typeof window.setTimeout;
      });
      await page.waitForTimeout(1500);
      const rate = async (el: ElementHandle) => {
        const read = () => el.evaluate((node) => Number((node as HTMLElement).dataset.frames));
        const before = await read();
        await page.waitForTimeout(3000);
        return ((await read()) - before) / 3;
      };
      const host = (await page.$('.lb-nb-stage'))!;
      const idle = await rate(host);
      expect(idle).toBeGreaterThan(0);
      expect(idle, 'idle frames per second').toBeLessThanOrEqual(12);
      await page.locator('.lb-nav a[href="/contato"]').click();
      await page.waitForURL('**/contato');
      await expect.poll(() => page.locator('.lb-nb').count(), { timeout: 10000 }).toBe(0);
      const gone = await rate(host);
      expect(gone, 'frames per second after leaving').toBe(0);
    } finally {
      await context.close();
    }
  }, 60000);

  // Shaders that never report ready keep compileAsync pending, as a stuck driver would.
  const stuckCompile = `
    window.__polls = 0;
    const getExtension = WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension = function (name) {
      return name === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91b1 } : getExtension.call(this, name);
    };
    const getProgramParameter = WebGL2RenderingContext.prototype.getProgramParameter;
    WebGL2RenderingContext.prototype.getProgramParameter = function (program, name) {
      if (name !== 0x91b1) return getProgramParameter.call(this, program, name);
      window.__polls++;
      window.__gl = this;
      return false;
    };
  `;
  const polls = (page: Page) => page.evaluate(() => (window as unknown as { __polls: number }).__polls);
  /** The notebook renderer is the one context that asks for the compile status. */
  const contextLost = (page: Page) => page.evaluate(() => (window as unknown as { __gl: WebGL2RenderingContext }).__gl.isContextLost());
  async function openStuck() {
    const opened = await openHome({ width: 1440, height: 900 }, 'no-preference');
    await opened.page.addInitScript(stuckCompile);
    await opened.page.reload({ waitUntil: 'load' });
    await expect.poll(() => polls(opened.page), { timeout: 15000 }).toBeGreaterThan(0);
    return opened;
  }

  test('a compile that never ends falls back to the still image and frees the renderer', async () => {
    const { context, page } = await openStuck();
    try {
      await page.waitForSelector(still, { timeout: 15000 });
      expect(await page.locator('.lb-nb-stage canvas').count()).toBe(0);
      expect(await contextLost(page)).toBe(true);
      const before = await polls(page);
      await page.waitForTimeout(500);
      expect(await polls(page)).toBe(before);
    } finally {
      await context.close();
    }
  }, 45000);

  test('leaving the home during the compile frees the renderer and its timer', async () => {
    const { context, page } = await openStuck();
    try {
      await page.locator('.lb-nav a[href="/contato"]').click();
      await page.waitForURL('**/contato');
      await expect.poll(() => contextLost(page), { timeout: 5000 }).toBe(true);
      await page.waitForTimeout(500);
      const before = await polls(page);
      await page.waitForTimeout(500);
      expect(await polls(page)).toBe(before);
    } finally {
      await context.close();
    }
  }, 45000);

  test('losing the context during the compile shows the still image before the timeout', async () => {
    const { context, page } = await openStuck();
    try {
      await page.evaluate(() =>
        (window as unknown as { __gl: WebGL2RenderingContext }).__gl.getExtension('WEBGL_lose_context')!.loseContext(),
      );
      await page.waitForSelector(still, { timeout: 4000 });
      await page.waitForTimeout(500);
      const before = await polls(page);
      await page.waitForTimeout(500);
      expect(await polls(page)).toBe(before);
    } finally {
      await context.close();
    }
  }, 45000);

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

  const current = (page: Page) => page.locator('.lb-tour-step[aria-current="step"] .lb-tour-step-title').textContent();
  const shot = (page: Page) =>
    page.locator('.lb-tour-shot img').evaluate((el) => {
      const img = el as HTMLImageElement;
      return { src: img.currentSrc, loaded: img.complete && img.naturalWidth > 0 };
    });

  async function openTour(options: { viewport: { width: number; height: number }; hasTouch?: boolean }) {
    const opened = await openHome(options.viewport, 'no-preference', 'load');
    if (!options.hasTouch) {
      await opened.page.goto(`${origin}/projetos/xtconta`, { waitUntil: 'networkidle' });
      return opened;
    }
    await opened.context.close();
    const context = await browser!.newContext({ viewport: options.viewport, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto(`${origin}/projetos/xtconta`, { waitUntil: 'networkidle' });
    return { context, page };
  }

  test('the tour advances on screen, holds on hover, and keyboard choices stop it until resumed', async () => {
    const { context, page } = await openTour({ viewport: { width: 1440, height: 900 } });
    try {
      const tour = page.locator('.lb-tour');
      await tour.scrollIntoViewIfNeeded();
      await expect.poll(() => tour.getAttribute('data-running')).toBe('true');
      await expect.poll(() => current(page), { timeout: 12000 }).toBe('Painel por status');
      await page.locator('.lb-tour-window').hover();
      await expect.poll(() => tour.getAttribute('data-running')).toBe('false');
      await page.mouse.move(0, 0);
      await expect.poll(() => tour.getAttribute('data-running')).toBe('true');
      await page.getByRole('button', { name: 'Próximo' }).focus();
      await page.keyboard.press('Enter');
      expect(await current(page)).toBe('Revisão campo a campo');
      expect(await shot(page)).toMatchObject({ src: expect.stringMatching(/revisao-[^/]*\.webp$/) });
      expect(await tour.getAttribute('data-running')).toBe('false');
      await page.getByRole('button', { name: 'Retomar', exact: true }).press('Enter');
      await expect.poll(() => tour.getAttribute('data-running')).toBe('true');
      await page.getByRole('button', { name: 'Pausar', exact: true }).press('Enter');
      expect(await tour.getAttribute('data-running')).toBe('false');
      await page.getByRole('button', { name: 'Anterior' }).press('Enter');
      expect(await current(page)).toBe('Painel por status');
      await expect.poll(async () => (await shot(page)).loaded).toBe(true);
      expect(await page.locator('.lb-tour img').count()).toBe(1);
      expect(await cspViolations(page)).toEqual([]);
    } finally {
      await context.close();
    }
  }, 60000);

  test('the global pause stops the tour and swaps screens without a transition', async () => {
    const { context, page } = await openTour({ viewport: { width: 1440, height: 900 } });
    try {
      await page.locator('.lb-footer').getByRole('button', { name: 'Pausar animação' }).click();
      await page.locator('.lb-tour').scrollIntoViewIfNeeded();
      expect(await page.locator('.lb-tour-toggle').count()).toBe(0);
      expect(await page.locator('.lb-tour').getAttribute('data-running')).toBe('false');
      await page.getByRole('button', { name: 'Próximo' }).click();
      expect(await current(page)).toBe('Painel por status');
      expect(await page.locator('.lb-tour-shot').evaluate((el) => [getComputedStyle(el).opacity, getComputedStyle(el).transitionDuration])).toEqual(['1', expect.stringMatching(/^(0s|0\.001s)/)]);
    } finally {
      await context.close();
    }
  }, 30000);

  test.each([
    [390, 844],
    [844, 390],
    [768, 900],
    [1440, 900],
  ])('the tour fits %i x %i and answers to touch with the right capture', async (width, height) => {
    const { context, page } = await openTour({ viewport: { width, height }, hasTouch: true });
    try {
      await page.getByRole('button', { name: 'Próximo' }).tap();
      await expect.poll(async () => (await shot(page)).loaded).toBe(true);
      expect((await shot(page)).src).toMatch(width <= 900 ? /painel-mobile-/ : /painel-(?!mobile)/);
      await page.locator('.lb-tour-step').nth(4).tap();
      expect(await current(page)).toBe('Encaminhar o aprovado');
      expect(await page.locator('.lb-tour-spot:visible').count()).toBe(1);
      const small = await page.locator('.lb-tour button').evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().height < 44).length);
      expect(small).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    } finally {
      await context.close();
    }
  }, 30000);

  test.each([
    [390, 844],
    [1440, 900],
  ])('the web toggle and the diagram answer to keyboard and touch at %i x %i', async (width, height) => {
    const context = await browser!.newContext({ viewport: { width, height }, hasTouch: true });
    try {
      const page = await context.newPage();
      await page.goto(`${origin}/servicos/desenvolvimento-web`, { waitUntil: 'networkidle' });
      const visible = () => page.locator('.lb-web-shot').evaluateAll((els) => els.filter((el) => getComputedStyle(el).visibility === 'visible').map((el) => el.getAttribute('src')));
      await expect.poll(visible).toEqual([expect.stringMatching(/web-desktop-/)]);
      await page.getByRole('button', { name: 'Celular' }).press('Enter');
      await expect.poll(visible).toEqual([expect.stringMatching(/web-phone-/)]);
      await page.getByRole('button', { name: 'Computador' }).tap();
      await expect.poll(visible).toEqual([expect.stringMatching(/web-desktop-/)]);

      await page.goto(`${origin}/servicos/integracoes-e-apis`, { waitUntil: 'networkidle' });
      const detail = () => page.locator('.lb-diagram-detail > p[data-active="true"]').textContent();
      const height0 = await page.locator('.lb-diagram').evaluate((el) => el.getBoundingClientRect().height);
      await page.getByRole('button', { name: 'API', exact: true }).press('Space');
      expect(await detail()).toMatch(/converte para o formato/);
      await page.getByRole('button', { name: 'Monitoramento' }).tap();
      expect(await detail()).toMatch(/avisa a equipe/);
      expect(await page.locator('.lb-diagram-path > li[data-reached="true"]').count()).toBe(4);
      expect(await page.locator('.lb-diagram').evaluate((el) => el.getBoundingClientRect().height)).toBe(height0);
    } finally {
      await context.close();
    }
  }, 30000);

  test.each([
    [390, 844, /upload-mobile-/],
    [1440, 900, /upload-(?!mobile)/],
  ])('project and service pages ask for their first screen once, ahead of the app, at %i x %i', async (width, height, name) => {
    const context = await browser!.newContext({ viewport: { width, height } });
    try {
      const page = await context.newPage();
      const shots: string[] = [];
      page.on('request', (r) => /upload[^/]*\.webp$/.test(r.url()) && shots.push(r.url()));
      await page.goto(`${origin}/projetos/xtconta`, { waitUntil: 'networkidle' });
      expect(await page.locator('head link[rel="preload"][as="image"]').getAttribute('href')).toMatch(name);
      expect(shots).toHaveLength(1);
      shots.length = 0;
      await page.goto(`${origin}/servicos/desenvolvimento-de-software`, { waitUntil: 'networkidle' });
      expect(await page.locator('head link[rel="preload"][as="image"]').getAttribute('href')).toMatch(name);
      expect(await page.locator('.lb-tour img').getAttribute('loading')).toBe('eager');
      expect(shots).toHaveLength(1);
      await page.goto(`${origin}/contato`, { waitUntil: 'networkidle' });
      expect(await page.locator('head link[rel="preload"][as="image"]').count()).toBe(0);
    } finally {
      await context.close();
    }
  }, 30000);

  test('project tabs on the home answer to arrows, Home and End', async () => {
    const { context, page } = await openHome({ width: 1440, height: 900 }, 'no-preference');
    try {
      const tabs = page.locator('#projetos [role="tab"]');
      const total = await tabs.count();
      const state = () => tabs.evaluateAll((els) => [
        els.findIndex((el) => el.getAttribute('aria-selected') === 'true'),
        els.indexOf(document.activeElement as HTMLElement),
      ]);
      await tabs.first().focus();
      for (const [key, index] of [['ArrowRight', 1], ['End', total - 1], ['ArrowRight', 0], ['ArrowLeft', total - 1], ['Home', 0]] as const) {
        await page.keyboard.press(key);
        await expect.poll(state).toEqual([index, index]);
      }
      expect(await page.locator('#projetos [role="tabpanel"]:visible').count()).toBe(1);
    } finally {
      await context.close();
    }
  }, 30000);

  test.each([
    [390, 844],
    [844, 390],
  ])('a tap on a step below the screen brings the screen back at %i x %i', async (width, height) => {
    const { context, page } = await openTour({ viewport: { width, height }, hasTouch: true });
    try {
      const last = page.locator('.lb-tour-step').last();
      await last.evaluate((el) => el.scrollIntoView({ block: 'end' }));
      await last.tap();
      // Visible part of the screen: all of it, or as much as the viewport holds.
      const shown = () => page.locator('.lb-tour-stage').evaluate((el) => {
        const r = el.getBoundingClientRect();
        return (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / Math.min(r.height, innerHeight);
      });
      await expect.poll(shown).toBeGreaterThan(0.95);
    } finally {
      await context.close();
    }
  }, 30000);

  test('the tour window keeps a readable width on a short desktop screen', async () => {
    const { context, page } = await openTour({ viewport: { width: 1280, height: 540 } });
    try {
      expect((await page.locator('.lb-tour-window').boundingBox())!.width).toBeGreaterThanOrEqual(511);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    } finally {
      await context.close();
    }
  }, 30000);

  test('the site backdrop stays the size of the window on a tall page, behind it, and stops when paused', async () => {
    const { context, page } = await openTour({ viewport: { width: 1920, height: 1080 } });
    try {
      await page.waitForSelector('.lb-site-backdrop canvas', { timeout: 15000 });
      const seen = await page.evaluate(() => {
        const host = document.querySelector('.lb-site-backdrop')!;
        const canvas = host.querySelector('canvas')!;
        return { position: getComputedStyle(host).position, body: getComputedStyle(document.body).backgroundColor, w: canvas.width, h: canvas.height };
      });
      expect(seen).toEqual({ position: 'fixed', body: 'rgba(0, 0, 0, 0)', w: 960, h: 540 });
      // Far down the page the corner of the window is still painted by the backdrop.
      await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
      // Paused first, so the only difference between the two captures is the canvas.
      await page.locator('.lb-footer').getByRole('button', { name: 'Pausar animação' }).click();
      await page.waitForTimeout(500);
      const drawn = await page.screenshot();
      await page.locator('.lb-site-backdrop canvas').evaluate((el) => ((el as HTMLElement).style.visibility = 'hidden'));
      expect(drawn.equals(await page.screenshot())).toBe(false);
    } finally {
      await context.close();
    }
  }, 30000);
  test('the site backdrop freezes while paused and moves again when resumed', async () => {
    const { context, page } = await openTour({ viewport: { width: 1440, height: 900 } });
    try {
      await page.waitForSelector('.lb-site-backdrop canvas', { timeout: 15000 });
      const toggle = page.locator('.lb-footer').getByRole('button', { name: /(Pausar|Retomar) animação/ });
      // Everything over the backdrop is made invisible for the capture: only the canvas can differ.
      const content = (opacity: string) =>
        page.evaluate((value) => {
          const host = document.querySelector('.lb-site-backdrop')!;
          for (const el of host.parentElement!.children) if (el !== host) (el as HTMLElement).style.opacity = value;
        }, opacity);
      const capture = async () => {
        await content('0');
        await page.waitForTimeout(800);
        const shot = await page.screenshot();
        await content('');
        return shot;
      };
      await toggle.click();
      const paused = await capture();
      expect((await capture()).equals(paused)).toBe(true);
      await toggle.click();
      expect((await capture()).equals(paused)).toBe(false);
    } finally {
      await context.close();
    }
  }, 30000);

  test('without WebGL the backdrop keeps its CSS gradient and adds no canvas', async () => {
    const context = await browser!.newContext({ viewport: { width: 1440, height: 900 } });
    try {
      await context.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
      });
      const page = await context.newPage();
      await page.goto(`${origin}/contato`, { waitUntil: 'networkidle' });
      const host = page.locator('.lb-site-backdrop');
      expect(await host.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('radial-gradient');
      expect(await host.locator('canvas').count()).toBe(0);
    } finally {
      await context.close();
    }
  }, 30000);

  test('the screen size buttons fit a 320px phone', async () => {
    const context = await browser!.newContext({ viewport: { width: 320, height: 640 }, hasTouch: true });
    try {
      const page = await context.newPage();
      await page.goto(`${origin}/servicos/desenvolvimento-web`, { waitUntil: 'networkidle' });
      const boxes = await page.locator('.lb-seg-btn').evaluateAll((els) => els.map((el) => {
        const r = el.getBoundingClientRect();
        const p = el.closest<HTMLElement>('.lb-web')!.getBoundingClientRect();
        return { inside: r.left >= p.left - 0.5 && r.right <= p.right + 0.5, top: r.top, height: r.height, clipped: el.scrollWidth > el.clientWidth };
      }));
      expect(boxes.map((b) => [b.inside, b.clipped, b.height >= 44])).toEqual([[true, false, true], [true, false, true]]);
      expect(boxes[0]!.top).toBe(boxes[1]!.top);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    } finally {
      await context.close();
    }
  }, 30000);

  const banner = '.cookie-banner';
  const stored = (page: Page) => page.evaluate(() => localStorage.getItem('knust-cookie-consent-v1'));

  test.each([
    [390, 844],
    [1440, 900],
  ])('cookie banner: light, equal choices, persists and reopens from the footer at %i x %i', async (width, height) => {
    const context = await firstVisit({ viewport: { width, height } });
    try {
      const page = await context.newPage();
      await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
      await page.locator(banner).waitFor();
      expect(await page.locator(banner).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)');
      const looks = await page.locator(`${banner} button`).evaluateAll((els) => els.map((el) => {
        const { backgroundColor, color, borderTopColor } = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return [backgroundColor, color, borderTopColor, Math.round(r.width), Math.round(r.height), r.height >= 44].join();
      }));
      expect(looks).toHaveLength(2);
      expect(looks[0]).toBe(looks[1]);
      expect(looks[0]).toContain('true');
      await page.getByRole('button', { name: 'Recusar' }).click();
      expect(await page.locator(banner).count()).toBe(0);
      expect(await stored(page)).toBe('rejected');
      await page.reload({ waitUntil: 'networkidle' });
      expect(await page.locator(banner).count()).toBe(0);
      const reopen = page.getByRole('button', { name: 'Preferências de cookies' });
      await reopen.focus();
      await reopen.press('Enter');
      expect(await page.evaluate(() => document.activeElement?.className)).toBe('cookie-banner');
      await page.keyboard.press('Tab');
      await page.getByRole('button', { name: 'Aceitar' }).press('Enter');
      expect(await stored(page)).toBe('accepted');
      expect(await reopen.evaluate((el) => el === document.activeElement)).toBe(true);
    } finally {
      await context.close();
    }
  }, 30000);

  test('cookie banner leaves the form button and the footer reachable on a phone', async () => {
    const context = await firstVisit({ viewport: { width: 390, height: 844 }, hasTouch: true });
    try {
      const page = await context.newPage();
      await page.goto(`${origin}/contato`, { waitUntil: 'networkidle' });
      const top = () => page.locator(banner).evaluate((el) => el.getBoundingClientRect().top);
      const submit = page.locator('main button[type="submit"]');
      await submit.focus();
      await expect.poll(async () => (await submit.boundingBox())!.y + (await submit.boundingBox())!.height - (await top())).toBeLessThanOrEqual(0);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect.poll(async () => {
        const box = (await page.locator('.lb-footer-inner').boundingBox())!;
        return box.y + box.height - (await top());
      }).toBeLessThanOrEqual(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    } finally {
      await context.close();
    }
  }, 30000);

  test('cookie banner is light on the dark login page and works with storage blocked', async () => {
    const context = await firstVisit({ viewport: { width: 390, height: 844 } });
    try {
      await context.addInitScript("Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } })");
      const page = await context.newPage();
      await page.goto(`${origin}/entrar`, { waitUntil: 'networkidle' });
      expect(await page.locator(banner).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)');
      await page.getByRole('button', { name: 'Aceitar' }).click();
      expect(await page.locator(banner).count()).toBe(0);
    } finally {
      await context.close();
    }
  }, 30000);

  // Signed-in portal with the API answered by fixtures: no real account or backend.
  async function openPortalPage(width: number, height: number, path: string, answered = false) {
    const context = await (answered ? browser!.newContext.bind(browser) : firstVisit)({ viewport: { width, height }, hasTouch: width < 900 });
    context.setDefaultTimeout(5000);
    await context.addInitScript("sessionStorage.setItem('knust.session', JSON.stringify({ token: 'fake-token', expiresAt: Date.now() + 3600000 }))");
    await context.route('**/me/**', (route) => route.fulfill({
      json: route.request().url().endsWith('/me/entitlement')
        ? { active: true, kind: 'lifetime', planId: 'vitalicio', currentPeriodEnd: null, cancelAtPeriodEnd: false }
        : { items: [] },
    }));
    const page = await context.newPage();
    await page.goto(`${origin}${path}`, { waitUntil: 'networkidle' });
    await page.locator(answered ? '.kp-copy-btn, .kp-page-title' : banner).first().waitFor();
    return { context, page };
  }
  const bannerTop = (page: Page) => page.locator(banner).evaluate((el) => el.getBoundingClientRect().top);
  const bottomOf = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().bottom);

  test.each([
    [390, 844],
    [390, 667],
  ])('cookie banner leaves the portal drawer, toasts and assistant usable at %i x %i', async (width, height) => {
    const { context, page } = await openPortalPage(width, height, '/conta/instalacao');
    try {
      const top = await bannerTop(page);
      await page.locator('.kp-menu-btn').tap();
      await expect.poll(async () => (await bottomOf(page, '.kp-sidebar')) - top).toBeLessThanOrEqual(0.5);
      const logout = page.locator('.kp-sidebar .kp-logout');
      await logout.scrollIntoViewIfNeeded();
      // A trial tap fails if anything covers the button.
      await logout.tap({ trial: true, timeout: 5000 });
      await page.keyboard.press('Escape');
      await expect.poll(() => page.locator('.kp-sidebar').evaluate((el) => getComputedStyle(el).visibility)).toBe('hidden');

      await page.locator('.ad-fab').tap();
      await expect.poll(async () => (await bottomOf(page, '.ad-fab')) - top).toBeLessThanOrEqual(0.5);
      const panel = await page.locator('.ad-panel').evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
      expect(panel.top).toBeGreaterThanOrEqual(0);
      expect(panel.bottom).toBeLessThanOrEqual(top);
      await page.locator('.ad-close').tap();

      await page.locator('main .kp-copy-btn').first().tap();
      await page.locator('.ui-toast').waitFor();
      await expect.poll(async () => (await bottomOf(page, '.ui-toast')) - top).toBeLessThanOrEqual(0.5);
    } finally {
      await context.close();
    }
  }, 30000);

  test('cookie banner does not cover the sticky payment bar of the checkout', async () => {
    const context = await firstVisit({ viewport: { width: 1440, height: 900 } });
    try {
      const page = await context.newPage();
      await page.goto(`${origin}/checkout`, { waitUntil: 'networkidle' });
      const height = await page.locator(banner).evaluate((el) => el.getBoundingClientRect().height);
      expect(await page.locator('.co-pay-bar').evaluate((el) => parseFloat(getComputedStyle(el).bottom))).toBeGreaterThanOrEqual(height);
    } finally {
      await context.close();
    }
  }, 30000);

  const states = (sizes: [number, number][]) => sizes.flatMap(([w, h]) => [[w, h, 'open', false] as const, [w, h, 'answered', true] as const]);

  test.each(states([[390, 844], [390, 667], [1024, 600], [1440, 900]]))(
    'the assistant panel never pushes page content over the topbar at %i x %i with the banner %s',
    async (width, height, _state, answered) => {
      const { context, page } = await openPortalPage(width, height, '/conta/instalacao', answered);
      try {
        await page.locator('.ad-fab').click();
        await page.evaluate(() => window.scrollTo(0, 600));
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
        const hits = await page.evaluate(() => {
          const bar = document.querySelector('.kp-topbar')!.getBoundingClientRect();
          const owners: string[] = [];
          for (let x = bar.left + 4; x < bar.right - 4; x += 16) {
            for (let y = bar.top + 4; y < bar.bottom - 4; y += 12) {
              const el = document.elementFromPoint(x, y);
              owners.push(el?.closest('.kp-topbar') ? 'topbar' : el?.closest('.ad') ? 'dock' : `${el?.tagName}.${el?.className}`);
            }
          }
          const close = document.querySelector('.ad-close')!.getBoundingClientRect();
          return {
            strangers: owners.filter((o) => o !== 'topbar' && o !== 'dock'),
            topbar: owners.includes('topbar'),
            close: Boolean(document.elementFromPoint(close.x + close.width / 2, close.y + close.height / 2)?.closest('.ad-close')),
            inMain: Boolean(document.querySelector('.kp-main .ad')),
            inShell: Boolean(document.querySelector('.kp-shell > .ad')),
          };
        });
        expect(hits).toEqual({ strangers: [], topbar: true, close: true, inMain: false, inShell: true });
        await page.keyboard.press('Escape');
        expect(await page.locator('.ad-panel').isHidden()).toBe(true);
        if (width < 900) {
          await page.locator('.ad-fab').click();
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.locator('.kp-menu-btn').click();
          await expect.poll(() => page.locator('.kp-backdrop').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
          expect(await page.locator('.ad-fab').evaluate((el) => {
            const r = el.getBoundingClientRect();
            return Boolean(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.ad'));
          })).toBe(false);
        }
      } finally {
        await context.close();
      }
    },
    30000,
  );

  test.each(states([[1024, 600], [1440, 900]]))('the desktop sidebar fits the window at %i x %i with the banner %s', async (width, height, _state, answered) => {
    const { context, page } = await openPortalPage(width, height, '/conta/instalacao', answered);
    try {
      const limit = answered ? height - 16 : await bannerTop(page);
      await expect.poll(async () => (await bottomOf(page, '.kp-sidebar')) - limit).toBeLessThanOrEqual(0.5);
    } finally {
      await context.close();
    }
  }, 30000);
});

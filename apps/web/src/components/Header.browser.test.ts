import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, preview, type PreviewServer } from 'vite';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';

type Reply<T> = { id: number; result: T; error?: { message: string } };

function waitForExit(child: ChildProcess, timeoutMs: number): Promise<boolean> {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return Promise.resolve(true);
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      child.off('exit', onExit);
      resolve(false);
    }, timeoutMs);

    function onExit() {
      clearTimeout(timeout);
      resolve(true);
    }

    child.once('exit', onExit);
  });
}

function connect(url: string) {
  const socket = new WebSocket(url);
  const opened = new Promise<void>((resolve, reject) => {
    socket.addEventListener('open', () => resolve(), { once: true });
    socket.addEventListener('error', () => reject(new Error('Edge DevTools connection failed')), { once: true });
  });
  let nextId = 0;

  async function send<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    await opened;
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        dispose();
        reject(new Error(`No response from Edge DevTools for ${method}`));
      }, 5000);

      function dispose() {
        clearTimeout(timeout);
        socket.removeEventListener('message', receive);
        socket.removeEventListener('close', disconnected);
      }

      function disconnected() {
        dispose();
        reject(new Error(`Edge DevTools disconnected while handling ${method}`));
      }

      function receive(event: MessageEvent<string>) {
        const reply = JSON.parse(event.data) as Reply<T>;
        if (reply.id !== id) return;
        dispose();
        if (reply.error) reject(new Error(`${method}: ${reply.error.message}`));
        else resolve(reply.result);
      }

      socket.addEventListener('message', receive);
      socket.addEventListener('close', disconnected, { once: true });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evaluate<T>(expression: string): Promise<T> {
    const { result, exceptionDetails } = await send<{
      result: { value: T; description?: string };
      exceptionDetails?: { text: string };
    }>('Runtime.evaluate', { expression, returnByValue: true });
    if (exceptionDetails) throw new Error(result.description ?? exceptionDetails.text);
    return result.value;
  }

  return { send, evaluate, close: () => socket.close() };
}

const header = `document.querySelector('header')`;
const topCta = `[...${header}.querySelectorAll('a')].find(link => link.textContent.trim() === 'Ver planos' && !link.closest('nav'))`;
const menuToggle = `${header}.querySelector('button[aria-controls="menu-mobile"]')`;
const menuCta = `[...document.querySelectorAll('#menu-mobile a')].find(link => link.textContent.trim() === 'Ver planos')`;
const visible = (element: string) => `Boolean(${element}?.checkVisibility({ visibilityProperty: true, opacityProperty: true }))`;

// Opt in with KNUST_BROWSER_TEST=1. EDGE_PATH can point to a local Chromium executable.
describe.runIf(process.env.KNUST_BROWSER_TEST === '1')('Header in Chromium', () => {
  let fixtureDir: string | undefined;
  let server: PreviewServer | undefined;
  let edge: ChildProcess | undefined;
  let page: ReturnType<typeof connect> | undefined;
  let origin: string;
  let navigation = 0;

  beforeAll(async () => {
    fixtureDir = await mkdtemp(join(tmpdir(), 'knust-header-'));
    const profile = join(fixtureDir, 'profile');
    const config = {
      root: fileURLToPath(new URL('../../', import.meta.url)),
      mode: 'production',
      logLevel: 'error' as const,
      build: { outDir: join(fixtureDir, 'dist'), emptyOutDir: false },
    };
    await build(config);
    server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0, open: false } });
    const address = server.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('Vite preview did not open a TCP port');
    origin = `http://127.0.0.1:${address.port}`;

    const executable = process.env.EDGE_PATH ?? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
    edge = spawn(executable, [
      '--headless=new', '--no-first-run', '--use-gl=angle', '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader', '--remote-debugging-port=0',
      `--user-data-dir=${profile}`, 'about:blank',
    ], { stdio: 'ignore', windowsHide: true });
    await new Promise<void>((resolve, reject) => {
      edge?.once('spawn', resolve);
      edge?.once('error', reject);
    });

    const portFile = join(profile, 'DevToolsActivePort');
    const port = await vi.waitFor(async () => {
      if (edge?.exitCode !== null) throw new Error(`Edge exited before opening DevTools: ${edge?.exitCode}`);
      return (await readFile(portFile, 'utf8')).split(/\r?\n/)[0];
    }, { timeout: 10000, interval: 100 });
    const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json() as {
      type: string; webSocketDebuggerUrl: string;
    }[];
    const target = targets.find(({ type }) => type === 'page');
    if (!target) throw new Error('No page target opened in Edge');
    page = connect(target.webSocketDebuggerUrl);
    // These tests are about the header: mark the /setup intro as already seen so it never competes for the frame.
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: "sessionStorage.setItem('knust-intro-seen', '1'); localStorage.setItem('knust-cookie-consent-v1', 'rejected')" });
  }, 30000);

  afterAll(async () => {
    try {
      if (edge) {
        // Browser.close may disconnect DevTools before replying. The exit event is the confirmation.
        void page?.send('Browser.close').catch(() => undefined);
        if (!(await waitForExit(edge, page ? 3000 : 0))) {
          edge.kill('SIGKILL');
          if (!(await waitForExit(edge, 3000))) throw new Error('Edge did not exit. Temporary fixture retained.');
        }
      }
    } finally {
      page?.close();
      await server?.close();
    }
    if (fixtureDir) await rm(fixtureDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }, 15000);

  async function openAt(width: number, height: number) {
    const browser = page;
    if (!browser) throw new Error('Edge page was not initialized');
    const url = `${origin}/setup?navigation=${++navigation}`;
    await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await browser.send('Page.navigate', { url });
    await expect.poll(() => browser.evaluate(`location.href === ${JSON.stringify(url)} && Boolean(${header})`), {
      timeout: 10000,
    }).toBe(true);
    expect(await browser.evaluate('innerWidth')).toBe(width);
    return browser;
  }

  test.each([
    { width: 390, height: 844, cta: false, mobileMenu: true },
    { width: 639, height: 900, cta: false, mobileMenu: true },
    { width: 640, height: 900, cta: true, mobileMenu: true },
    { width: 641, height: 900, cta: true, mobileMenu: true },
    { width: 1440, height: 900, cta: true, mobileMenu: false },
  ])('applies the CTA and navigation breakpoints at $width × $height', async ({ width, height, cta, mobileMenu }) => {
    const browser = await openAt(width, height);
    expect(await browser.evaluate(`Boolean(${topCta})`)).toBe(true);
    expect(await browser.evaluate(visible(topCta))).toBe(cta);
    expect(await browser.evaluate(visible(menuToggle))).toBe(mobileMenu);
    expect(await browser.evaluate(visible(`${header}.querySelector('nav[aria-label="Principal"]')`))).toBe(!mobileMenu);
  }, 15000);

  test('opens the mobile menu, restores focus on Escape and navigates through its CTA', async () => {
    const browser = await openAt(390, 844);
    async function click(element: string) {
      const { x, y } = await browser.evaluate<{ x: number; y: number }>(`(() => {
        const rect = (${element}).getBoundingClientRect();
        return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      })()`);
      await browser.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await browser.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    }

    expect(await browser.evaluate(`${menuToggle}.getAttribute('aria-expanded')`)).toBe('false');
    await click(menuToggle);
    await expect.poll(() => browser.evaluate(visible(menuCta))).toBe(true);
    expect(await browser.evaluate(`${menuToggle}.getAttribute('aria-expanded')`)).toBe('true');
    await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await expect.poll(() => browser.evaluate(`document.querySelector('#menu-mobile') === null`)).toBe(true);
    expect(await browser.evaluate(`document.activeElement === ${menuToggle}`)).toBe(true);

    await click(menuToggle);
    await expect.poll(() => browser.evaluate(visible(menuCta))).toBe(true);
    await click(menuCta);
    await expect.poll(() => browser.evaluate('location.hash')).toBe('#planos');
    expect(await browser.evaluate('location.pathname')).toBe('/setup');
    await expect.poll(() => browser.evaluate(`document.querySelector('#menu-mobile') === null`)).toBe(true);
  }, 15000);

  test('reproduces the previous conflicting display utilities at 390 px', async () => {
    const browser = await openAt(390, 844);
    expect(await browser.evaluate(visible(topCta))).toBe(false);
    // Recreate the original CTA only in this browser page, without changing the shared worktree.
    await browser.evaluate(`(() => {
      const link = ${topCta};
      link.classList.remove('max-sm:hidden');
      link.classList.add('hidden', ['sm', 'inline-flex'].join(':'));
    })()`);
    expect(await browser.evaluate(visible(topCta))).toBe(true);
  }, 15000);
});

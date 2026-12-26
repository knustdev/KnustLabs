import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Assistant, RELATED_DOCS } from '../pages/Assistant';
import { AssistantChat, FALLBACK_LINKS, SUGGESTIONS, UNAVAILABLE_TITLE, Unavailable, suggestionsFor } from './AssistantChat';
import { HistoryView } from './AssistantHistory';
import { AssistantDock } from './AssistantDock';
import { AssistantHolo } from './AssistantHolo';
import { fetchAssistantConversations, sendAssistantMessage } from './api';

const dir = __dirname;
const sources = readdirSync(dir).filter((f) => /\.(tsx?|css)$/.test(f) && !f.endsWith('.test.tsx'));
const pageFiles = ['../pages/Assistant.tsx', '../pages/Assistant.css'];

describe('isolation from the protected landing hologram', () => {
  it('no assistant file references hologram code', () => {
    const files = [...sources.map((f) => join(dir, f)), ...pageFiles.map((f) => join(dir, f))];
    expect(files.length).toBeGreaterThan(5);
    expect(sources).toContain('AssistantHistory.tsx');
    for (const f of files) {
      const t = readFileSync(f, 'utf8');
      expect(t, f).not.toMatch(/hologram|holo-protected|Holo[A-Z]\w*\.tsx|components\/Holo/i);
    }
  });
});

describe('markup', () => {
  const html = (el: ReactElement) => renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>);

  it('has no inline style', () => {
    for (const el of [<AssistantHolo key="h" state="thinking" />, <AssistantChat key="c" token="t" />, <AssistantDock key="d" token="t" />, <Assistant key="a" />]) {
      expect(html(el)).not.toMatch(/\sstyle=/);
    }
  });

  it('renders all suggestions and a labelled input', () => {
    const h = html(<AssistantChat token="t" />);
    expect(SUGGESTIONS).toHaveLength(6);
    for (const s of SUGGESTIONS) expect(h).toContain(s);
    expect(h).toContain('aria-live="polite"');
    expect(h).toContain('Mensagem para o assistente');
  });

  it('holo exposes state via data-state', () => {
    for (const s of ['idle', 'listening', 'thinking', 'responding'] as const) {
      expect(renderToStaticMarkup(<AssistantHolo state={s} />)).toContain(`data-state="${s}"`);
    }
  });

  it('page has title, history, related docs and help; no fabricated messages', () => {
    const h = html(<Assistant />);
    expect(h).toContain('Assistente IA');
    expect(h).toContain('Histórico');
    expect(h).toContain('Documentação relacionada');
    for (const d of RELATED_DOCS) expect(h).toContain(`href="${d.to}"`);
    expect(h).toContain('href="/conta/suporte"');
    expect(h).not.toContain('ac-msg');
  });

  it('suggestions are contextual and fall back to the general list', () => {
    expect(suggestionsFor('/conta/downloads')).toContain('Qual arquivo devo baixar?');
    expect(suggestionsFor('/conta/instalacao/')).toContain('Como instalo o setup?');
    expect(suggestionsFor('/conta/outra')).toBe(SUGGESTIONS);
    const h = renderToStaticMarkup(<MemoryRouter initialEntries={['/conta/suporte']}><AssistantChat token="t" /></MemoryRouter>);
    expect(h).toContain('Como abro um chamado?');
  });

  it('page and chat styles use no hardcoded color', () => {
    const css = readFileSync(join(dir, '../pages/Assistant.css'), 'utf8');
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/--accent-ink|--surface-2|--k-glass/);
  });
});

describe('history view', () => {
  const view = (state: Parameters<typeof HistoryView>[0]['state']) => renderToStaticMarkup(<HistoryView state={state} />);
  it('is honest in every state', () => {
    expect(view({ kind: 'loading' })).toContain('Carregando');
    expect(view({ kind: 'unavailable' })).toContain('Não foi possível carregar o histórico');
    expect(view({ kind: 'expired' })).toContain('Sessão expirada');
    expect(view({ kind: 'ready', items: [] })).toContain('Nenhuma conversa anterior');
    expect(view({ kind: 'ready', items: [{ id: 'c1' }] })).toContain('Conversa');
  });
});

describe('api client', () => {
  it('maps 404 and 501 to notAvailable', async () => {
    for (const status of [404, 501]) {
      const f = vi.fn(async () => new Response('', { status }));
      expect(await sendAssistantMessage('t', { message: 'oi' }, f as unknown as typeof fetch)).toEqual({ ok: false, reason: 'notAvailable' });
      expect(await fetchAssistantConversations('t', f as unknown as typeof fetch)).toBe('notAvailable');
    }
  });

  it('maps network, 500 and malformed bodies to unavailable', async () => {
    for (const f of [
      vi.fn(async () => new Response('', { status: 500 })),
      vi.fn(async () => { throw new TypeError('network'); }),
      vi.fn(async () => new Response(JSON.stringify({ reply: 'x' }), { status: 200 })),
    ]) {
      expect(await sendAssistantMessage('t', { message: 'oi' }, f as unknown as typeof fetch)).toEqual({ ok: false, reason: 'unavailable' });
    }
  });

  it('401 is unauthorized; ok body keeps only internal sources', async () => {
    const f401 = vi.fn(async () => new Response('', { status: 401 }));
    expect(await sendAssistantMessage('t', { message: 'oi' }, f401 as unknown as typeof fetch)).toEqual({ ok: false, reason: 'unauthorized' });
    const ok = vi.fn(async () =>
      new Response(
        JSON.stringify({
          conversationId: 'c1',
          reply: 'Veja o guia.',
          sources: [{ title: 'Guia', to: '/conta/tutoriais' }, { title: 'Ruim', to: 'javascript:alert(1)' }, { title: 'Ext', to: '//evil.com' }],
          handoff: true,
        }),
        { status: 200 },
      ),
    );
    const r = await sendAssistantMessage('tok', { conversationId: 'c0', message: 'oi' }, ok as unknown as typeof fetch);
    expect(r).toEqual({ ok: true, data: { conversationId: 'c1', reply: 'Veja o guia.', sources: [{ title: 'Guia', to: '/conta/tutoriais' }], handoff: true } });
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/me\/assistant\/messages$/);
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer tok');
    expect(JSON.parse(init.body as string)).toEqual({ conversationId: 'c0', message: 'oi' });
  });
});

describe('unavailable state', () => {
  it('names the problem and links to installation, tutorials and support', () => {
    const h = renderToStaticMarkup(<MemoryRouter><Unavailable /></MemoryRouter>);
    expect(h).toContain(UNAVAILABLE_TITLE);
    for (const l of FALLBACK_LINKS) expect(h).toContain(`href="${l.to}"`);
    expect(FALLBACK_LINKS.map((l) => l.to)).toEqual(['/conta/instalacao', '/conta/tutoriais', '/conta/suporte']);
  });

  it('offers retry only when a handler is given', () => {
    const wrap = (el: ReactElement) => renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>);
    expect(wrap(<Unavailable onRetry={() => {}} />)).toContain('Tentar novamente');
    expect(wrap(<Unavailable />)).not.toContain('Tentar novamente');
  });

  it('expired session points to login instead', () => {
    const h = renderToStaticMarkup(<MemoryRouter><Unavailable expired /></MemoryRouter>);
    expect(h).toContain('href="/entrar"');
    expect(h).not.toContain(UNAVAILABLE_TITLE);
  });

  it('chat renders no assistant message or unavailable notice before any send', () => {
    const h = renderToStaticMarkup(<MemoryRouter><AssistantChat token="t" /></MemoryRouter>);
    expect(h).not.toContain('ac-assistant');
    expect(h).not.toContain(UNAVAILABLE_TITLE);
  });
});

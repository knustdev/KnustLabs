import { existsSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { INSTALL_TRACKS } from '../content/install';
import { Installation } from './Installation';

const TUTORIAL = 'C:\\Users\\ryanz\\Downloads\\Setup Knust\\TUTORIAL.md';
const html = () => renderToStaticMarkup(<MemoryRouter><Installation /></MemoryRouter>);

describe('Installation', () => {
  it('renders tablist, progress, downloads link, undo section and no inline style', () => {
    const h = html();
    expect(h).toContain('role="tablist"');
    expect(h).toContain('0 de 8 etapas');
    expect(h).toContain('salvo neste navegador');
    expect(h).toContain('href="/conta/downloads"');
    expect(h).toContain('Desfazer');
    expect(h).toContain('Copiar');
    expect(h).toContain('type="checkbox"');
    expect(h).not.toMatch(/\sstyle=/);
  });

  it('tracks are independent with their own steps', () => {
    const [claude, codex] = INSTALL_TRACKS;
    expect(claude!.steps).toHaveLength(8);
    expect(codex!.steps).toHaveLength(7);
    const all = (t: typeof claude) => t!.steps.flatMap((s) => s.commands ?? []).map((c) => c.command);
    expect(all(claude)).toContain('node instalar.mjs claude');
    expect(all(claude)).not.toContain('node instalar.mjs codex');
    expect(all(codex)).toContain('node instalar.mjs codex');
    expect(all(codex).some((c) => c.startsWith('/plugin'))).toBe(false);
    expect(codex!.steps.some((s) => s.warning?.includes('dependem da sua conta'))).toBe(true);
  });

  it.skipIf(!existsSync(TUTORIAL))('every displayed command exists literally in TUTORIAL.md', () => {
    const text = readFileSync(TUTORIAL, 'utf8');
    const cmds = INSTALL_TRACKS.flatMap((t) => t.steps.flatMap((s) => s.commands ?? [])).map((c) => c.command);
    for (const c of cmds) {
      if (c === 'prepare este repositório para o Setup Knust') continue; // quoted prose in the tutorial, checked below
      expect(text, c).toContain(c);
    }
    expect(text).toContain('"prepare este repositório para o Setup Knust"');
  });
});

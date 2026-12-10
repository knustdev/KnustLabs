import { existsSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { INSTALL_TRACKS } from '../content/install';
import { Installation } from './Installation';

const TUTORIAL = 'C:\\Users\\ryanz\\Downloads\\Setup Knust\\TUTORIAL.md';
const html = () => renderToStaticMarkup(<MemoryRouter><Installation /></MemoryRouter>);
const STAGES = ['Pré-requisitos', 'Preparação', 'Download', 'Instalação', 'Configuração', 'Verificação', 'Primeira utilização'];

describe('Installation', () => {
  it('renders tablist, progress, downloads link, undo section and no inline style', () => {
    const h = html();
    expect(h).toContain('role="tablist"');
    expect(h).toContain('0 de 7 etapas');
    expect(h).toContain('salvo neste navegador');
    expect(h).toContain('href="/conta/downloads"');
    expect(h).toContain('Desfazer');
    expect(h).toContain('Copiar');
    expect(h).toContain('<progress');
    expect(h).not.toMatch(/\sstyle=/);
  });

  it('shows the seven stages in order for each track', () => {
    for (const t of INSTALL_TRACKS) {
      expect(t.steps.map((s) => s.title)).toEqual(STAGES);
    }
  });

  it('renders the solutions section with the documented errors only', () => {
    const h = html();
    expect(h).toContain('Soluções de erros');
    expect(h).toContain('Se os plugins context-mode e caveman não estiverem ativos, rode os comandos abaixo.');
    expect(h).toContain('Abra o Codex e aprove os hooks em Settings &gt; Hooks. Reinicie o Codex.');
    expect(h).toContain('Não foi possível conectar. Verifique sua internet e tente novamente.');
  });

  it('renders the Codex model-name warning as an alert callout', () => {
    expect(html()).toContain('kp-surface--alert');
  });

  it('tracks are independent with their own steps', () => {
    const [claude, codex] = INSTALL_TRACKS;
    expect(claude!.steps).toHaveLength(7);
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

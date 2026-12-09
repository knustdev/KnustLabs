import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { INSTALL_TRACKS } from '../content/install';
import {
  PLANNED_VIDEOS,
  PLANNED_VIDEO_LABEL,
  TUTORIALS,
  TUTORIAL_CATEGORIES,
  readingMinutes,
  tutorialSearchEntries,
} from '../content/tutorials';
import { TutorialDetail } from './TutorialDetail';
import { Tutorials, matchesTutorial } from './Tutorials';

const list = () => renderToStaticMarkup(<MemoryRouter><Tutorials /></MemoryRouter>);
const detail = (slug: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/conta/tutoriais/${slug}`]}>
      <Routes><Route path="/conta/tutoriais/:slug" element={<TutorialDetail />} /></Routes>
    </MemoryRouter>,
  );

describe('catalog', () => {
  it('has unique slugs and known categories', () => {
    const slugs = TUTORIALS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const cats = new Set(TUTORIAL_CATEGORIES.map((c) => c.id));
    expect(TUTORIAL_CATEGORIES).toHaveLength(10);
    for (const t of TUTORIALS) expect(cats.has(t.category), t.slug).toBe(true);
    for (const t of TUTORIALS) if (t.next) expect(slugs, t.slug).toContain(t.next);
  });

  it('has the required tutorials', () => {
    const slugs = TUTORIALS.map((t) => t.slug);
    expect(slugs).toEqual(expect.arrayContaining(['comece-por-aqui', 'instalar-com-claude-code', 'instalar-com-codex']));
  });

  it('any video.src points to an existing file under apps/web/public', () => {
    for (const t of TUTORIALS) {
      if (!t.video) continue;
      const file = resolve(__dirname, '../../../public', t.video.src.replace(/^\//, ''));
      expect(existsSync(file), `${t.slug}: ${t.video.src}`).toBe(true);
    }
  });

  it('has no video yet and two planned videos tied to install tutorials', () => {
    expect(TUTORIALS.filter((t) => t.video)).toHaveLength(0);
    expect(PLANNED_VIDEOS).toHaveLength(2);
    for (const v of PLANNED_VIDEOS) expect(TUTORIALS.some((t) => t.slug === v.tutorialSlug)).toBe(true);
  });

  it('every command block exists literally in install.ts data', () => {
    const known = new Set(INSTALL_TRACKS.flatMap((t) => t.steps.flatMap((s) => s.commands ?? [])).map((c) => c.command));
    for (const t of TUTORIALS) {
      for (const b of t.blocks) if (b.type === 'command') expect(known.has(b.command), `${t.slug}: ${b.command}`).toBe(true);
    }
    const claude = TUTORIALS.find((t) => t.slug === 'instalar-com-claude-code')!;
    const codex = TUTORIALS.find((t) => t.slug === 'instalar-com-codex')!;
    const cmds = (t: typeof claude) => t.blocks.flatMap((b) => (b.type === 'command' ? [b.command] : []));
    expect(cmds(claude)).toContain('node instalar.mjs claude');
    expect(cmds(codex)).toContain('node instalar.mjs codex');
  });

  it('lists the 8 agents and 8 skills of the package', () => {
    const t = TUTORIALS.find((x) => x.slug === 'skills-e-agentes')!;
    const lists = t.blocks.filter((b) => b.type === 'list');
    expect(lists.map((l) => (l.type === 'list' ? l.items.length : 0))).toEqual([8, 8]);
  });

  it('reading time is words / 200, at least 1 minute', () => {
    expect(readingMinutes({ title: 'a', description: 'b', blocks: [] })).toBe(1);
    const long = { title: '', description: '', blocks: [{ type: 'paragraph' as const, text: Array(401).fill('x').join(' ') }] };
    expect(readingMinutes(long)).toBe(3);
  });

  it('exposes search entries for every tutorial', () => {
    const e = tutorialSearchEntries();
    expect(e).toHaveLength(TUTORIALS.length);
    expect(e[0]).toMatchObject({ to: `/conta/tutoriais/${TUTORIALS[0]!.slug}` });
  });

  it('filters by title/description (accent-insensitive) and level', () => {
    const t = TUTORIALS.find((x) => x.slug === 'instalar-com-codex')!;
    expect(matchesTutorial(t, 'INSTALAR', 'todos')).toBe(true);
    expect(matchesTutorial(t, 'instalacao nada', 'todos')).toBe(false);
    expect(matchesTutorial(t, '', 'Intermediário')).toBe(false);
    expect(matchesTutorial(t, '', 'Iniciante')).toBe(true);
  });
});

describe('Tutorials page', () => {
  it('shows header, overall progress, search, level filter and no inline style', () => {
    const h = list();
    expect(h).toContain('Central de aprendizagem');
    expect(h).toContain(`0 de ${TUTORIALS.length} tutoriais concluídos`);
    expect(h).toContain('salvo neste navegador');
    expect(h).toContain('type="search"');
    expect(h).toContain('<progress');
    expect(h).toContain('Todos os níveis');
    expect(h).not.toMatch(/\sstyle=/);
  });

  it('renders the 10 categories, with Em breve for empty ones', () => {
    const h = list();
    for (const c of TUTORIAL_CATEGORIES) expect(h).toContain(c.title);
    const empty = TUTORIAL_CATEGORIES.filter((c) => !TUTORIALS.some((t) => t.category === c.id));
    expect(empty.length).toBeGreaterThan(0);
    expect((h.match(/Em breve\./g) ?? []).length).toBe(empty.length);
  });

  it('cards link to details and flag the planned videos', () => {
    const h = list();
    expect(h).toContain('href="/conta/tutoriais/instalar-com-claude-code"');
    expect(h).toContain('min de leitura');
    expect(h).toContain('Não concluído');
    expect((h.match(new RegExp(PLANNED_VIDEO_LABEL, 'g')) ?? []).length).toBe(2);
  });
});

describe('TutorialDetail', () => {
  it('renders blocks, commands, done button, next step and planned-video label without a player', () => {
    const h = detail('instalar-com-claude-code');
    expect(h).toContain('Instalar com Claude Code');
    expect(h).toContain('node instalar.mjs claude');
    expect(h).toContain('Copiar');
    expect(h).toContain('aria-pressed="false"');
    expect(h).toContain('Marcar como concluído');
    expect(h).toContain('Próxima etapa');
    expect(h).toContain('Voltar para Tutoriais');
    expect(h).toContain(PLANNED_VIDEO_LABEL);
    expect(h).not.toContain('<video');
    expect(h).not.toMatch(/\sstyle=/);
  });

  it('shows not found for an unknown slug', () => {
    const h = detail('nao-existe');
    expect(h).toContain('Tutorial não encontrado');
  });
});

import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Entitlement } from '../../lib/account';
import { UNDO_TEXT } from '../content/install';
import {
  PRODUCT_GROUPS,
  PRODUCT_INSTALL_FLAGS,
  PRODUCT_OS,
  PRODUCT_REQUIREMENTS,
  PRODUCT_TOOLS,
  PRODUCT_VERSION,
} from '../content/product';
import { AGENTS, REQUESTS, SKILLS } from '../content/tutorials';
import { ProductView } from './Product';

const ent = (active: boolean, planId: string | null = 'anual'): Entitlement => ({
  active,
  kind: active ? 'subscription' : null,
  planId,
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
});

const pv = (e: Entitlement | null, status: 'loading' | 'ready' | 'unavailable' = 'ready') =>
  renderToStaticMarkup(
    <MemoryRouter>
      <ProductView status={status} entitlement={e} />
    </MemoryRouter>,
  );

const group = (title: string) => PRODUCT_GROUPS.find((g) => g.title === title);
/** Texto como aparece no HTML renderizado (aspas escapadas). */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const TAB_NAMES = [
  'Visão geral',
  'Incluído',
  'Funcionalidades',
  'Agentes',
  'Skills',
  'Regras e rubricas',
  'Roteador de modelos',
  'Segundo cérebro',
  'Monitor de limites',
  'Instalador',
  'Compatibilidade',
  'Requisitos técnicos',
  'Histórico de versões',
];

describe('conteúdo do produto', () => {
  it('lista os 8 agentes e as 8 skills knust-* em nomes reais', () => {
    expect(group('Agentes')?.items).toHaveLength(8);
    expect(group('Skills')?.items).toHaveLength(8);
    for (const item of [...(group('Agentes')?.items ?? []), ...(group('Skills')?.items ?? [])]) {
      expect(item).toMatch(/^knust-[a-z-]+$/);
    }
  });

  it('agentes e skills têm descrição para cada nome da lista', () => {
    expect(AGENTS.map((a) => a.name)).toEqual(group('Agentes')?.items);
    expect(SKILLS.map((s) => s.name)).toEqual(group('Skills')?.items);
    for (const item of [...AGENTS, ...SKILLS]) expect(item.description.length).toBeGreaterThan(20);
  });

  it('monitor de limites é grupo próprio, separado de ponte', () => {
    expect(group('Monitor de limites')?.items.some((i) => i.includes('85%'))).toBe(true);
    expect(group('Ponte e monitor de limites')).toBeUndefined();
    expect(group('Ponte')?.items.some((i) => i.includes('Codex'))).toBe(true);
  });

  it('flags do instalador vêm de --cofre e --aceito', () => {
    expect(PRODUCT_INSTALL_FLAGS.map((f) => f.flag)).toEqual(['--cofre <pasta>', '--aceito']);
  });

  it('não declara versão: o pacote não traz número de versão', () => {
    expect(PRODUCT_VERSION).toBeNull();
  });

  it('requisitos incluem Node.js 20 ou superior', () => {
    expect(PRODUCT_REQUIREMENTS.some((r) => r.includes('Node.js 20 ou superior'))).toBe(true);
  });
});

describe('ProductView', () => {
  it('ativo: mostra plano, finalidade, versão e links na visão geral', () => {
    const h = pv(ent(true, 'vitalicio'));
    expect(h).toContain('Vitalício');
    expect(h).toContain('Ambiente completo para o Claude Code e o Codex');
    expect(h).toContain('definida na entrega');
    expect(h).toContain('href="/conta/downloads"');
    expect(h).toContain('href="/conta/instalacao"');
  });

  it('ativo: tem 13 abas com nomes fixos, cada uma com painel', () => {
    const h = pv(ent(true));
    expect(h.match(/role="tab"/g)).toHaveLength(13);
    expect(h.match(/role="tabpanel"/g)).toHaveLength(13);
    for (const name of TAB_NAMES) expect(h).toContain(`>${name}</button>`);
  });

  it('ativo: envolve as abas em área que rola na horizontal no mobile', () => {
    expect(pv(ent(true))).toContain('class="kp-prod-tabs"');
    expect(readFileSync(new URL('./Product.css', import.meta.url), 'utf8')).toMatch(/\.kp-prod-tabs \.ui-tablist\s*\{[^}]*overflow-x:\s*auto/);
  });

  it('ativo: agentes e skills exibem a descrição de cada item', () => {
    const h = pv(ent(true));
    for (const item of [...AGENTS, ...SKILLS]) expect(h).toContain(esc(item.description));
  });

  it('ativo: funcionalidades mostra os pedidos e quem atende', () => {
    const h = pv(ent(true));
    for (const [pedido, atende] of REQUESTS) {
      expect(h).toContain(esc(pedido));
      expect(h).toContain(esc(atende));
    }
  });

  it('ativo: instalador mostra flags e texto de desfazer', () => {
    const h = pv(ent(true));
    expect(h).toContain(esc(UNDO_TEXT));
    expect(h).toContain('--cofre &lt;pasta&gt;');
    expect(h).toContain('--aceito');
  });

  it('ativo: compatibilidade e requisitos técnicos', () => {
    const h = pv(ent(true));
    for (const t of PRODUCT_TOOLS) expect(h).toContain(t);
    expect(h).toContain(PRODUCT_OS);
    for (const r of PRODUCT_REQUIREMENTS) expect(h).toContain(r);
  });

  it('ativo: histórico de versões é vazio e honesto', () => {
    const h = pv(ent(true));
    expect(h).toContain('Nenhuma versão publicada');
    expect(h).not.toContain('Atualizações');
  });

  it('ativo: mantém a seção de materiais complementares', () => {
    expect(pv(ent(true))).toContain('Materiais complementares');
  });

  it('inativo: sem links de downloads ou instalação', () => {
    const h = pv(ent(false));
    expect(h).toContain('Sem acesso ativo');
    expect(h).not.toContain('/conta/downloads');
    expect(h).not.toContain('/conta/instalacao');
    expect(h).not.toContain('role="tab"');
  });

  it('loading e falha: estados próprios, sem conteúdo do produto', () => {
    expect(pv(null, 'loading')).toContain('Carregando produto');
    const u = pv(null, 'unavailable');
    expect(u).toContain('Não foi possível carregar o produto');
    expect(u).toContain('ui-error-state');
    expect(u).not.toContain('role="tab"');
  });

  it('sem style inline (CSP) e sem número de versão inventado', () => {
    const h = pv(ent(true));
    expect(h).not.toContain('style="');
    expect(h).not.toMatch(/\bv\d+\.\d+/);
  });
});

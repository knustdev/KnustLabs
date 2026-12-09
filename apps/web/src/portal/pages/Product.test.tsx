import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Entitlement } from '../../lib/account';
import { PRODUCT_GROUPS, PRODUCT_REQUIREMENTS, PRODUCT_VERSION } from '../content/product';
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

describe('conteúdo do produto', () => {
  it('lista os 8 agentes e as 8 skills knust-* em nomes reais', () => {
    expect(group('Agentes')?.items).toHaveLength(8);
    expect(group('Skills')?.items).toHaveLength(8);
    for (const item of [...(group('Agentes')?.items ?? []), ...(group('Skills')?.items ?? [])]) {
      expect(item).toMatch(/^knust-[a-z-]+$/);
    }
  });

  it('não declara versão: o pacote não traz número de versão', () => {
    expect(PRODUCT_VERSION).toBeNull();
  });

  it('requisitos incluem Node.js 20 ou superior', () => {
    expect(PRODUCT_REQUIREMENTS.some((r) => r.includes('Node.js 20 ou superior'))).toBe(true);
  });
});

describe('ProductView', () => {
  it('ativo: mostra plano, finalidade, requisitos, sistema testado e links', () => {
    const h = pv(ent(true, 'vitalicio'));
    expect(h).toContain('Vitalício');
    expect(h).toContain('Ambiente completo para o Claude Code e o Codex');
    expect(h).toContain('definida na entrega');
    expect(h).toContain('Node.js 20 ou superior');
    expect(h).toContain('Testado no Windows 11');
    expect(h).toContain('O que está incluído no seu acesso');
    expect(h).toContain('knust-organizer');
    expect(h).toContain('href="/conta/downloads"');
    expect(h).toContain('href="/conta/instalacao"');
    expect(h).toContain('Nenhuma atualização registrada');
  });

  it('ativo: mantém as seções complementares', () => {
    const h = pv(ent(true));
    expect(h).toContain('Materiais complementares');
    expect(h).toContain('Atualizações');
  });

  it('inativo: sem links de downloads ou instalação', () => {
    const h = pv(ent(false));
    expect(h).toContain('Sem acesso ativo');
    expect(h).not.toContain('/conta/downloads');
    expect(h).not.toContain('/conta/instalacao');
  });

  it('loading e indisponível: estados do PortalState, sem conteúdo do produto', () => {
    expect(pv(null, 'loading')).toContain('Carregando produto');
    const u = pv(null, 'unavailable');
    expect(u).toContain('Produto indisponível');
    expect(u).not.toContain('O que está incluído');
  });

  it('sem style inline (CSP) e sem número de versão inventado', () => {
    const h = pv(ent(true));
    expect(h).not.toContain('style="');
    expect(h).not.toMatch(/\bv\d+\.\d+/);
  });
});

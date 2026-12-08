import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Entitlement } from '../../lib/account';
import { DownloadsView } from './Downloads';
import { ProductView } from './Product';

const ent = (active: boolean, planId: string | null = 'anual'): Entitlement => ({
  active,
  kind: active ? 'subscription' : null,
  planId,
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
});
const noop = () => undefined;
const dl = (p: Partial<Parameters<typeof DownloadsView>[0]> = {}) =>
  renderToStaticMarkup(<DownloadsView status="ready" entitlement={ent(true)} onDownload={noop} {...p} />);

describe('DownloadsView', () => {
  it('active: shows package card with Baixar button and unavailable history', () => {
    const h = dl();
    expect(h).toContain('Knust AI Setup');
    expect(h).toContain('ZIP');
    expect(h).toContain('Baixar');
    expect(h).toContain('Histórico de versões');
    expect(h).toContain('Indisponível');
  });

  it('inactive: no download button, explains', () => {
    const h = dl({ entitlement: ent(false) });
    expect(h).not.toContain('Baixar');
    expect(h).toContain('Sem acesso ativo');
  });

  it('loading and unavailable: no button', () => {
    expect(dl({ status: 'loading', entitlement: null })).not.toContain('Baixar');
    expect(dl({ status: 'unavailable', entitlement: null })).not.toContain('Baixar');
  });

  it('busy sets aria-busy and disables button', () => {
    const h = dl({ busy: true });
    expect(h).toContain('aria-busy="true"');
    expect(h).toContain('disabled');
  });

  it('shows feedback by reason', () => {
    expect(dl({ feedback: { kind: 'error', reason: 'limit' } })).toContain('limite de 5 cópias');
    expect(dl({ feedback: { kind: 'error', reason: 'network' } })).toContain('role="alert"');
    expect(dl({ feedback: { kind: 'success', filename: 'Setup-Knust-KN-1.zip' } })).toContain('Setup-Knust-KN-1.zip');
  });

  it('copies: loading by default, unavailable, empty and table', () => {
    expect(dl()).toContain('Carregando cópias geradas');
    const u = dl({ copies: { state: 'unavailable' } });
    expect(u).toContain('Cópias geradas');
    expect(u).not.toContain('<table');
    expect(dl({ copies: { state: 'ready', data: [] } })).toContain('Nenhuma cópia gerada ainda');
    const t = dl({ copies: { state: 'ready', data: [{ id: 'KN-ABC123', planId: 'anual', createdAt: '2026-12-01T10:00:00Z' }] } });
    expect(t).toContain('KN-ABC123');
    expect(t).toContain('Anual');
    expect(t).toContain('01/12/2026');
  });

  it('invents no version, size, hash or date', () => {
    expect(dl()).not.toMatch(/sha-?256|\bMB\b|\bv\d+\.\d+|\d{2}\/\d{2}\/\d{4}/i);
  });
});

describe('ProductView', () => {
  const pv = (e: Entitlement | null, status: 'loading' | 'ready' | 'unavailable' = 'ready') =>
    renderToStaticMarkup(
      <MemoryRouter>
        <ProductView status={status} entitlement={e} />
      </MemoryRouter>,
    );

  it('active: description, plan, link to downloads, unavailable sections', () => {
    const h = pv(ent(true, 'vitalicio'));
    expect(h).toContain('Todos os arquivos, recursos e materiais incluídos na sua assinatura.');
    expect(h).toContain('Vitalício');
    expect(h).toContain('href="/conta/downloads"');
    expect(h).toContain('Materiais complementares');
    expect(h).toContain('Atualizações');
  });

  it('inactive: no downloads link', () => {
    expect(pv(ent(false))).not.toContain('/conta/downloads');
  });

  it('unavailable: no downloads link', () => {
    expect(pv(null, 'unavailable')).not.toContain('/conta/downloads');
  });
});

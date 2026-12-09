import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Entitlement, LicenseInfo } from '../../lib/account';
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
const SHA = 'a'.repeat(64);
const license: LicenseInfo = {
  active: true,
  kind: 'subscription',
  planId: 'anual',
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
  licensee: null,
  latestCopy: null,
  downloadsLast24h: 2,
  downloadsPerDay: 5,
};
const dl = (p: Partial<Parameters<typeof DownloadsView>[0]> = {}) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <DownloadsView status="ready" entitlement={ent(true)} onDownload={noop} {...p} />
    </MemoryRouter>,
  );

describe('DownloadsView', () => {
  it('active: main ZIP card with Baixar, categories and real history', () => {
    const h = dl();
    expect(h).toContain('Knust AI Setup — cópia personalizada');
    expect(h).toContain('Formato: ZIP');
    expect(h).toContain('Baixar');
    expect(h).toContain('href="/conta/instalacao"');
    for (const c of ['A. Arquivo principal', 'B. Instalação e configuração', 'C. Documentação', 'D. Recursos adicionais', 'Atualizações', 'Histórico de downloads']) {
      expect(h).toContain(c);
    }
    expect(h).toContain('Nenhum arquivo publicado nesta categoria.');
    expect(h).toContain('Nenhuma nova versão publicada.');
    expect(h).toContain('Aguardando publicação pela API');
    expect(dl({ copies: { state: 'ready', data: [] } })).toContain('Nenhum download realizado ainda');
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

  it('busy sets aria-busy, disables button and shows starting then downloading', () => {
    const starting = dl({ busy: true, progress: 'starting' });
    expect(starting).toContain('aria-busy="true"');
    expect(starting).toContain('disabled');
    expect(starting).toContain('Iniciando…');
    expect(dl({ busy: true, progress: 'downloading' })).toContain('Baixando…');
  });

  it('shows feedback by state', () => {
    const err = dl({ feedback: { kind: 'error', reason: 'limit' } });
    expect(err).toContain('limite de 5 cópias');
    expect(err).toContain('Tentar novamente');
    expect(dl({ feedback: { kind: 'error', reason: 'network' } })).toContain('role="alert"');
    const ok = dl({ feedback: { kind: 'success', filename: 'Setup-Knust-KN-1.zip' } });
    expect(ok).toContain('Download concluído: Setup-Knust-KN-1.zip');
    expect(ok).toContain('aria-live="polite"');
  });

  it('daily limit uses real license usage, generic notice otherwise', () => {
    expect(dl({ license: { state: 'ready', data: license } })).toContain('Cópias nas últimas 24 h: 2 de 5.');
    expect(dl({ license: { state: 'unavailable' } })).toContain('Limite de 5 cópias por dia.');
  });

  it('shows SHA-256 with copy and verification only when API sends a valid hash', () => {
    const withHash = dl({ copies: { state: 'ready', data: [{ id: 'KN-1', planId: 'anual', createdAt: '2026-12-01T10:00:00Z', sha256: SHA }] } });
    expect(withHash).toContain(SHA);
    expect(withHash).toContain('Copiar SHA-256');
    expect(withHash).toContain('Get-FileHash -Algorithm SHA256');
    expect(withHash).toContain('sha256sum');
    const invalid = dl({ copies: { state: 'ready', data: [{ id: 'KN-1', planId: 'anual', createdAt: '2026-12-01T10:00:00Z', sha256: 'nope' }] } });
    expect(invalid).not.toContain('Copiar SHA-256');
    expect(invalid).toContain('aguardando publicação pela API');
  });

  it('copies history: loading, unavailable, empty and table', () => {
    expect(dl()).toContain('Carregando histórico');
    expect(dl({ copies: { state: 'unavailable' } })).toContain('Não foi possível carregar o histórico');
    expect(dl({ copies: { state: 'ready', data: [] } })).toContain('Nenhum download realizado ainda');
    const t = dl({ copies: { state: 'ready', data: [{ id: 'KN-ABC123', planId: 'anual', createdAt: '2026-12-01T10:00:00Z' }] } });
    expect(t).toContain('KN-ABC123');
    expect(t).toContain('Anual');
    expect(t).toContain('01/12/2026');
  });

  it('invents no version, size or date', () => {
    expect(dl()).not.toMatch(/\bMB\b|\bv\d+\.\d+|\d{2}\/\d{2}\/\d{4}/);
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

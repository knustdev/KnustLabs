import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Entitlement, LicenseInfo } from '../../lib/account';
import { DownloadsView, HISTORY_LIMIT, historyRows } from './Downloads';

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
    for (const c of ['01 Pacote principal', '02 Instaladores e scripts', '03 Documentação', '04 Recursos adicionais', 'Atualizações', 'Histórico de downloads']) {
      expect(h).toContain(c);
    }
    expect(h).toContain('Nenhum arquivo publicado nesta categoria.');
    expect(h).toContain('Nenhuma nova versão publicada.');
    // Fields the API does not send are honest, never invented.
    expect(h).toContain('Não informado');
    expect(h).toContain('Compatibilidade');
    expect(h).toContain('Finalidade');
    expect(dl({ copies: { status: 'ready', data: [] } })).toContain('Nenhum download realizado ainda');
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
    expect(dl({ license: { status: 'ready', data: license } })).toContain('Cópias nas últimas 24 h: 2 de 5.');
    expect(dl({ license: { status: 'error', kind: 'server', retryable: true } })).toContain('Limite de 5 cópias por dia.');
  });

  it('shows SHA-256 with copy and verification only when API sends a valid hash', () => {
    const withHash = dl({ copies: { status: 'ready', data: [{ id: 'KN-1', planId: 'anual', createdAt: '2026-12-01T10:00:00Z', sha256: SHA }] } });
    expect(withHash).toContain(SHA);
    expect(withHash).toContain('Copiar SHA-256');
    expect(withHash).toContain('Get-FileHash -Algorithm SHA256');
    expect(withHash).toContain('sha256sum');
    const invalid = dl({ copies: { status: 'ready', data: [{ id: 'KN-1', planId: 'anual', createdAt: '2026-12-01T10:00:00Z', sha256: 'nope' }] } });
    expect(invalid).not.toContain('Copiar SHA-256');
    expect(invalid).toContain('aguardando publicação pela API');
  });

  it('copies history: loading, unavailable, empty and table', () => {
    expect(dl()).toContain('Carregando histórico');
    expect(dl({ copies: { status: 'error', kind: 'server', retryable: true } })).toContain('O serviço está com problemas agora.');
    expect(dl({ copies: { status: 'ready', data: [] } })).toContain('Nenhum download realizado ainda');
    const t = dl({ copies: { status: 'ready', data: [{ id: 'KN-ABC123', planId: 'anual', createdAt: '2026-12-01T10:00:00Z' }] } });
    expect(t).toContain('KN-ABC123');
    expect(t).toContain('Anual');
    expect(t).toContain('01/12/2026');
  });

  it('tabs show counts: 1 real file, 3 empty categories; none when no access', () => {
    const h = dl();
    expect(h).toContain('role="tablist"');
    expect(h.match(/ui-badge[^>]*>1</g)?.length).toBe(1);
    expect(h.match(/ui-badge[^>]*>0</g)?.length).toBe(3);
    expect(dl({ entitlement: ent(false) }).match(/ui-badge[^>]*>0</g)?.length).toBe(4);
  });

  it('history shows the last-50 note, search/sort/category controls and no-results state', () => {
    const data = [{ id: 'KN-1', planId: 'anual', createdAt: '2026-12-01T10:00:00Z' }];
    const h = dl({ copies: { status: 'ready', data } });
    expect(h).toContain('últimas 50 cópias');
    expect(h).toContain('Buscar');
    expect(h).toContain('Ordenar por');
    expect(h).toContain('Mais recentes');
    expect(h).toContain('Todas as categorias');
  });

  it('historyRows: last 50, search by id/plan/date, category and sort', () => {
    const many = Array.from({ length: 60 }, (_, i) => ({
      id: 'KN-' + String(i).padStart(2, '0'),
      planId: i % 2 ? 'anual' : 'vitalicio',
      createdAt: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(),
    }));
    expect(historyRows(many, '', 'all', 'recent')).toHaveLength(HISTORY_LIMIT);
    expect(historyRows(many, '', 'all', 'recent')[0]?.id).toBe('KN-59');
    expect(historyRows(many, '', 'all', 'oldest')[0]?.id).toBe('KN-10');
    expect(historyRows(many, 'kn-59', 'all', 'id').map((c) => c.id)).toEqual(['KN-59']);
    expect(historyRows(many, 'vital', 'all', 'plan').every((c) => c.planId === 'vitalicio')).toBe(true);
    expect(historyRows(many, '', 'recursos', 'recent')).toEqual([]);
    expect(historyRows(many, 'zzz', 'principal', 'recent')).toEqual([]);
    expect(historyRows(many, '', 'principal', 'id')[0]?.id).toBe('KN-10');
  });

  it('invents no version, size or date', () => {
    expect(dl()).not.toMatch(/\bMB\b|\bv\d+\.\d+|\d{2}\/\d{2}\/\d{4}/);
  });
});

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { DownloadCopy, Entitlement, LicenseInfo } from '../../lib/account';
import type { Remote } from '../useRemote';
import { LicenseView } from './License';

const none: Remote<LicenseInfo> = { state: 'loading' };
const noCopies: Remote<DownloadCopy[]> = { state: 'loading' };
const render = (
  status: 'loading' | 'ready' | 'unavailable',
  entitlement: Entitlement | null,
  license: Remote<LicenseInfo> = none,
  copies: Remote<DownloadCopy[]> = noCopies,
) => renderToStaticMarkup(<LicenseView status={status} entitlement={entitlement} license={license} copies={copies} />);

const active: Entitlement = { active: true, kind: 'lifetime', planId: 'vitalicio', currentPeriodEnd: null, cancelAtPeriodEnd: false };
const inactive: Entitlement = { active: false, kind: null, planId: null, currentPeriodEnd: null, cancelAtPeriodEnd: false };
const info: LicenseInfo = {
  active: true,
  kind: 'subscription',
  planId: 'mensal',
  currentPeriodEnd: '2027-01-15T12:00:00Z',
  cancelAtPeriodEnd: true,
  licensee: 'cliente@example.com',
  latestCopy: { id: 'KN-ABC123', createdAt: '2026-12-01T10:00:00Z' },
  downloadsLast24h: 2,
  downloadsPerDay: 5,
};
const copies: DownloadCopy[] = [
  { id: 'KN-ABC123', planId: 'mensal', createdAt: '2026-12-01T10:00:00Z' },
  { id: 'KN-XYZ789', planId: 'mensal', createdAt: '2026-11-20T10:00:00Z' },
];

describe('License', () => {
  it('shows the title and an honest devices block', () => {
    const h = render('ready', active);
    expect(h).toContain('Minha licença');
    expect(h).toContain('Dispositivos');
    expect(h).toContain('Gestão de dispositivos indisponível: o instalador não registra ativações.');
    expect(h).not.toMatch(/<button[^>]*>Gerenciar/);
  });

  it('derives the access status from entitlement.active', () => {
    expect(render('ready', active)).toContain('Acesso ativo.');
    expect(render('ready', inactive)).toContain('Nenhum acesso ativo para este e-mail.');
    expect(render('loading', null)).toContain('Carregando…');
  });

  it('shows license details: copy id, issue date, type, daily limit and usage', () => {
    const h = render('ready', active, { state: 'ready', data: info });
    expect(h).toContain('Mensal');
    expect(h).toContain('Assinatura recorrente');
    expect(h).toContain('Válida até');
    expect(h).toContain('15/01/2027');
    expect(h).toContain('cliente@example.com');
    expect(h).toContain('KN-ABC123');
    expect(h).toContain('Data de emissão');
    expect(h).toContain('01/12/2026');
    expect(h).toContain('Copiar');
    expect(h).toContain('Limite diário');
    expect(h).toContain('Usadas nas últimas 24 h');
  });

  it('lifetime without copy: no expiry, no copy button, no invented id', () => {
    const h = render('ready', active, { state: 'ready', data: { ...info, kind: 'lifetime', planId: 'vitalicio', currentPeriodEnd: null, latestCopy: null } });
    expect(h).toContain('Sem expiração');
    expect(h).toContain('Nenhuma cópia gerada ainda');
    expect(h).not.toContain('Copiar');
    expect(h).not.toContain('Data de emissão');
  });

  it('unavailable license: error state, no invented data', () => {
    const h = render('ready', active, { state: 'unavailable' });
    expect(h).toContain('Detalhes da licença indisponíveis');
    expect(h).not.toContain('KN-');
    expect(h).not.toContain('Limite diário');
  });

  it('lists copies issued as per-copy activations', () => {
    const h = render('ready', active, { state: 'ready', data: info }, { state: 'ready', data: copies });
    expect(h).toContain('Ativações por cópia');
    expect(h).toContain('KN-XYZ789');
    expect(h).toContain('20/11/2026');
  });

  it('empty and unavailable copy history never invent rows', () => {
    expect(render('ready', active, { state: 'ready', data: info }, { state: 'ready', data: [] })).toContain('Nenhuma cópia emitida ainda.');
    const down = render('ready', active, { state: 'ready', data: info }, { state: 'unavailable' });
    expect(down).toContain('Ativações por cópia indisponíveis');
    expect(down).not.toContain('KN-XYZ789');
  });
});

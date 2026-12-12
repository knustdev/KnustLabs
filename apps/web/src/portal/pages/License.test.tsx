import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { DownloadCopy, Entitlement, LicenseInfo } from '../../lib/account';
import type { Remote } from '../useRemote';
import { LicenseView } from './License';

const none: Remote<LicenseInfo> = { status: 'loading' };
const noCopies: Remote<DownloadCopy[]> = { status: 'loading' };
const render = (
  status: 'loading' | 'ready' | 'unavailable',
  entitlement: Entitlement | null,
  license: Remote<LicenseInfo> = none,
  copies: Remote<DownloadCopy[]> = noCopies,
) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <LicenseView status={status} entitlement={entitlement} license={license} copies={copies} />
    </MemoryRouter>,
  );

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

  it('renders every group as its own labelled section, in order', () => {
    const h = render('ready', active, { status: 'ready', data: info }, { status: 'ready', data: copies });
    const titles = ['Resumo da licença', 'Identificação', 'Modalidade', 'Status', 'Ativações', 'Dispositivos', 'Histórico', 'Ações disponíveis'];
    const positions = titles.map((t) => h.indexOf(`>${t}</h2>`));
    positions.forEach((p) => expect(p).toBeGreaterThan(-1));
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('derives the access status from entitlement.active', () => {
    expect(render('ready', active)).toContain('Acesso ativo.');
    expect(render('ready', inactive)).toContain('Nenhum acesso ativo para este e-mail.');
    expect(render('loading', null)).toContain('Carregando…');
  });

  it('shows the plan name from the entitlement in the summary', () => {
    expect(render('ready', active)).toContain('Vitalício');
  });

  it('shows license details: copy id, issue date, type and licensee', () => {
    const h = render('ready', active, { status: 'ready', data: info });
    expect(h).toContain('Assinatura recorrente');
    expect(h).toContain('Válida até');
    expect(h).toContain('15/01/2027');
    expect(h).toContain('cliente@example.com');
    expect(h).toContain('KN-ABC123');
    expect(h).toContain('Data de emissão');
    expect(h).toContain('01/12/2026');
    expect(h).toContain('Copiar identificador');
  });

  it('marks the status block strongly: active and inactive are visually distinct', () => {
    const on = render('ready', active, { status: 'ready', data: info });
    expect(on).toContain('data-state="active"');
    expect(on).toContain('Licença ativa');
    expect(on).toContain('kp-surface--action');

    const off = render('ready', active, { status: 'ready', data: { ...info, active: false } });
    expect(off).toContain('data-state="inactive"');
    expect(off).toContain('Licença inativa');
    expect(off).not.toContain('kp-surface--action');
  });

  it('shows the real daily limit with a native progress bar and no inline style', () => {
    const h = render('ready', active, { status: 'ready', data: info });
    expect(h).toContain('Limite diário');
    expect(h).toContain('Usadas nas últimas 24 h');
    expect(h).toMatch(/<progress[^>]*max="5"[^>]*value="2"/);
    expect(h).toContain('2 de 5 cópias usadas nas últimas 24 h.');
    expect(h).not.toContain('style=');
  });

  it('omits the progress bar when the daily limit is zero (indeterminate in HTML)', () => {
    const h = render('ready', active, { status: 'ready', data: { ...info, downloadsPerDay: 0, downloadsLast24h: 0 } });
    expect(h).not.toContain('<progress');
  });

  it('lifetime without copy: no expiry, no copy button, no invented id', () => {
    const h = render('ready', active, { status: 'ready', data: { ...info, kind: 'lifetime', planId: 'vitalicio', currentPeriodEnd: null, latestCopy: null } });
    expect(h).toContain('Sem expiração');
    expect(h).toContain('Nenhuma cópia gerada ainda');
    expect(h).not.toContain('Copiar identificador');
    expect(h).not.toContain('Data de emissão');
  });

  it('unavailable license: error state, no invented data', () => {
    const h = render('ready', active, { status: 'error', kind: 'server', retryable: true });
    expect(h).toContain('O serviço está com problemas agora.');
    expect(h).not.toContain('KN-');
    expect(h).not.toContain('Limite diário');
    expect(h).not.toContain('<progress');
    expect(h).not.toContain('data-state=');
  });

  it('lists real copies in the shared table as the history', () => {
    const h = render('ready', active, { status: 'ready', data: info }, { status: 'ready', data: copies });
    expect(h).toContain('class="ui-table"');
    expect(h).toContain('<caption>Cópias emitidas para esta conta</caption>');
    expect(h).toContain('KN-XYZ789');
    expect(h).toContain('20/11/2026');
  });

  it('empty and unavailable history never invent rows', () => {
    expect(render('ready', active, { status: 'ready', data: info }, { status: 'ready', data: [] })).toContain('Nenhuma cópia emitida ainda.');
    const down = render('ready', active, { status: 'ready', data: info }, { status: 'error', kind: 'server', retryable: true });
    expect(down).toContain('O serviço está com problemas agora.');
    expect(down).not.toContain('KN-XYZ789');
  });

  it('offers real actions as links to existing portal pages', () => {
    const h = render('ready', active, { status: 'ready', data: info });
    expect(h).toContain('href="/conta/downloads"');
    expect(h).toContain('href="/conta/assinatura"');
    expect(h).toContain('href="/conta/suporte"');
  });
});

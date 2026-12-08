import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Entitlement, LicenseInfo } from '../../lib/account';
import type { Remote } from '../useRemote';
import { LicenseView } from './License';

const none: Remote<LicenseInfo> = { state: 'loading' };
const render = (status: 'loading' | 'ready' | 'unavailable', entitlement: Entitlement | null, license: Remote<LicenseInfo> = none) =>
  renderToStaticMarkup(<LicenseView status={status} entitlement={entitlement} license={license} />);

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

describe('License', () => {
  it('shows the title and the unavailable devices card', () => {
    const h = render('ready', active);
    expect(h).toContain('Minha licença');
    expect(h).toContain('Dispositivos');
    expect(h).toContain('Indisponível');
  });

  it('derives the access status from entitlement.active', () => {
    expect(render('ready', active)).toContain('Acesso ativo.');
    expect(render('ready', inactive)).toContain('Nenhum acesso ativo para este e-mail.');
    expect(render('loading', null)).toContain('Carregando…');
  });

  it('shows license details when ready', () => {
    const h = render('ready', active, { state: 'ready', data: info });
    expect(h).toContain('Mensal');
    expect(h).toContain('Assinatura recorrente');
    expect(h).toContain('Válida até');
    expect(h).toContain('15/01/2027');
    expect(h).toContain('cliente@example.com');
    expect(h).toContain('KN-ABC123');
    expect(h).toContain('Copiar');
    expect(h).toContain('2 de 5');
  });

  it('lifetime without copy: no expiry, no copy button', () => {
    const h = render('ready', active, { state: 'ready', data: { ...info, kind: 'lifetime', planId: 'vitalicio', currentPeriodEnd: null, latestCopy: null } });
    expect(h).toContain('Sem expiração');
    expect(h).toContain('Nenhuma cópia gerada ainda');
    expect(h).not.toContain('Copiar');
  });

  it('unavailable license: error state, no invented data', () => {
    const h = render('ready', active, { state: 'unavailable' });
    expect(h).toContain('Detalhes da licença indisponíveis');
    expect(h).not.toContain('KN-');
    expect(h).not.toContain('de 5');
  });
});

import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { planName, type Entitlement, type LicenseInfo, type PaymentItem } from '../../lib/account';
import type { Remote } from '../useRemote';
import { OverviewView, type OverviewViewProps } from './Overview';

const loading: Remote<never> = { state: 'loading' };
const unavailable: Remote<never> = { state: 'unavailable' };

const lifetime: Entitlement = { active: true, kind: 'lifetime', planId: 'vitalicio', currentPeriodEnd: null, cancelAtPeriodEnd: false };
const subscription: Entitlement = {
  active: true,
  kind: 'subscription',
  planId: 'mensal',
  currentPeriodEnd: '2027-01-15T12:00:00Z',
  cancelAtPeriodEnd: false,
};
const inactive: Entitlement = { active: false, kind: null, planId: null, currentPeriodEnd: null, cancelAtPeriodEnd: false };

const license: LicenseInfo = {
  active: true,
  kind: 'lifetime',
  planId: 'vitalicio',
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
  licensee: null,
  latestCopy: { id: 'KN-ABC123', createdAt: '2026-12-01T10:00:00Z' },
  downloadsLast24h: 2,
  downloadsPerDay: 5,
};

const base = (over: Partial<OverviewViewProps> = {}): OverviewViewProps => ({
  status: 'ready',
  entitlement: lifetime,
  license: { state: 'ready', data: license },
  downloads: { state: 'ready', data: [] },
  payments: { state: 'ready', data: [] },
  onManage: () => {},
  onLogout: () => {},
  ...over,
});

const render = (over: Partial<OverviewViewProps> = {}) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <OverviewView {...base(over)} />
    </MemoryRouter>,
  );

describe('Overview', () => {
  it('greets without inventing a name and lists quick links', () => {
    const h = render();
    expect(h).toContain('Olá');
    for (const to of ['/conta/downloads', '/conta/instalacao', '/conta/tutoriais', '/conta/assistente', '/conta/licenca', '/conta/suporte']) {
      expect(h).toContain(`href="${to}"`);
    }
  });

  it('lifetime plan never says it renews', () => {
    const h = render();
    expect(h).toContain('Vitalício');
    expect(h).toContain('Pagamento único, sem cobrança recorrente.');
    expect(h).not.toMatch(/renova/i);
    expect(h).not.toContain('Gerenciar assinatura');
  });

  it('subscription shows the renewal date and the manage button', () => {
    const h = render({ entitlement: subscription });
    expect(h).toContain('Renova em 15/01/2027');
    expect(h).toContain('Gerenciar assinatura');
  });

  it('cancelled subscription shows the end date instead of renewal', () => {
    const h = render({ entitlement: { ...subscription, cancelAtPeriodEnd: true } });
    expect(h).toContain('Encerra em 15/01/2027');
    expect(h).not.toContain('Renova em');
  });

  it('inactive access shows the empty state and the plans link', () => {
    const h = render({ entitlement: inactive });
    expect(h).toContain('Sem assinatura ativa');
    expect(h).toContain('Inativo');
    expect(h).toContain('Nenhum acesso ativo para este e-mail.');
    expect(h).toContain('Ver planos');
  });

  it('shows the license counters from /me/license when ready', () => {
    const h = render();
    expect(h).toContain('2 de 5');
    expect(h).toContain('Última cópia: 01/12/2026');
  });

  it('loading state: no invented data', () => {
    const h = render({ status: 'loading', entitlement: null, license: loading, downloads: loading, payments: loading });
    expect(h).toContain('Carregando…');
    expect(h).not.toContain('Ativo');
    expect(h).not.toContain('de 5');
    expect(h).toContain('Carregando atividade');
  });

  it('unavailable state: honest message, no invented numbers', () => {
    const h = render({ status: 'unavailable', entitlement: null, license: unavailable, downloads: unavailable, payments: unavailable });
    expect(h).toContain('Indisponível no momento.');
    expect(h).toContain('Atividade indisponível');
    expect(h).not.toContain(' de ');
  });

  it('activity lists real payments and copies, newest first', () => {
    const payments: PaymentItem[] = [{ kind: 'purchase', planId: 'vitalicio', status: 'paid', date: '2026-11-01T10:00:00Z', refunded: false, disputed: false }];
    const h = render({
      payments: { state: 'ready', data: payments },
      downloads: { state: 'ready', data: [{ id: 'KN-ZZZ', planId: 'vitalicio', createdAt: '2026-12-01T10:00:00Z' }] },
    });
    expect(h).toContain(`Cópia gerada · ${planName('vitalicio')}`);
    expect(h).toContain(`Compra única · ${planName('vitalicio')}`);
    expect(h.indexOf('Cópia gerada')).toBeLessThan(h.indexOf('Compra única'));
  });

  it('empty activity says so', () => {
    const h = render();
    expect(h).toContain('Nenhuma atividade ainda');
  });

  it('news section is honest when empty', () => {
    expect(render()).toContain('Nenhum comunicado publicado');
  });
});

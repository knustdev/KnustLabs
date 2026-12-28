import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { Entitlement } from '../../lib/account';
import type { PaymentItem } from '../../lib/account';
import { Billing, PaymentHistory } from './Billing';
import type { Remote } from '../useRemote';

const portal = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock('../usePortalData', () => ({ usePortalData: () => portal.current }));

const sub: Entitlement = { active: true, kind: 'subscription', planId: 'mensal', currentPeriodEnd: '2027-01-15T12:00:00Z', cancelAtPeriodEnd: false };
const lifetime: Entitlement = { active: true, kind: 'lifetime', planId: 'vitalicio', currentPeriodEnd: null, cancelAtPeriodEnd: false };
const inactive: Entitlement = { active: false, kind: null, planId: null, currentPeriodEnd: null, cancelAtPeriodEnd: false };

function render(status: 'loading' | 'ready' | 'unavailable', entitlement: Entitlement | null): string {
  portal.current = { token: 't', status, entitlement, logout: () => undefined };
  return renderToStaticMarkup(
    <MemoryRouter>
      <Billing />
    </MemoryRouter>,
  );
}

describe('Billing', () => {
  it('shows plan, modality, status and next charge of a subscription', () => {
    const h = render('ready', sub);
    expect(h).toContain('Mensal');
    expect(h).toContain('Assinatura recorrente');
    expect(h).toContain('Ativo');
    expect(h).toContain('Próxima cobrança');
    expect(h).toContain('15/01/2027');
    expect(h).toContain('Gerenciar cobrança');
  });

  it('shows access end date when cancellation is scheduled', () => {
    const h = render('ready', { ...sub, cancelAtPeriodEnd: true });
    expect(h).toContain('Acesso até');
    expect(h).toContain('cancelamento agendado');
  });

  it('lifetime: single payment, no renewal, no portal button', () => {
    const h = render('ready', lifetime);
    expect(h).toContain('Pagamento único, sem renovação');
    expect(h).toContain('Vitalício');
    expect(h).not.toContain('Gerenciar cobrança');
    expect(h).not.toContain('Próxima cobrança');
  });

  it('no access: empty state linking to plans, no portal button', () => {
    const h = render('ready', inactive);
    expect(h).toContain('Nenhuma assinatura ativa');
    expect(h).toContain('href="/setup#planos"');
    expect(h).not.toContain('Gerenciar cobrança');
  });

  it('shows loading and unavailable states without entitlement', () => {
    expect(render('loading', null)).toContain('Carregando sua assinatura');
    expect(render('unavailable', null)).toContain('Não foi possível consultar sua conta agora');
  });

  it('payment history is loading until the fetch resolves and invents no rows', () => {
    const h = render('ready', sub);
    expect(h).toContain('Carregando histórico de pagamentos');
    expect(h).not.toContain('<table');
  });

  const hist = (p: Remote<PaymentItem[]>) => renderToStaticMarkup(<MemoryRouter><PaymentHistory payments={p} /></MemoryRouter>);

  it('payment history unavailable: card pointing to Stripe portal, no table', () => {
    const h = hist({ status: 'error', kind: 'server', retryable: true });
    expect(h).toContain('Histórico de pagamentos');
    expect(h).toContain('portal de pagamento da Stripe');
    expect(h).not.toContain('<table');
  });

  it('payment history keeps the #pay-history anchor in every state', () => {
    for (const p of [{ status: 'loading' }, { status: 'ready', data: [] }, { status: 'error', kind: 'server', retryable: true }] as Remote<PaymentItem[]>[]) {
      expect(hist(p)).toContain('id="pay-history"');
    }
  });

  it('payment history empty: empty state', () => {
    expect(hist({ status: 'ready', data: [] })).toContain('Nenhum pagamento registrado');
  });

  it('payment history table: translated status, pt-BR date, badges', () => {
    const h = hist({
      status: 'ready',
      data: [
        { kind: 'purchase', planId: 'vitalicio', status: 'paid', date: '2026-12-01T10:00:00Z', refunded: true, disputed: false },
        { kind: 'subscription', planId: 'mensal', status: 'past_due', date: '2026-11-15T10:00:00Z', refunded: false, disputed: true },
      ],
    });
    expect(h).toContain('<table');
    expect(h).toContain('scope="col"');
    expect(h).toContain('Vitalício');
    expect(h).toContain('Compra única');
    expect(h).toContain('Pago');
    expect(h).toContain('Reembolsado');
    expect(h).toContain('Em atraso');
    expect(h).toContain('Assinatura');
    expect(h).toContain('Contestado');
    expect(h).toContain('01/12/2026');
    expect(h).not.toMatch(/R\$\s?\d|\d+,\d{2}/);
  });

  it('shows value as not informed: the API carries no price', () => {
    const h = render('ready', sub);
    expect(h).toContain('Valor');
    expect(h).toContain('Não informado');
  });
  it('subscription: renewal in its own section', () => {
    const h = render('ready', sub);
    expect(h).toContain('Dados da assinatura');
    expect(h).toContain('Renovação');
    expect(h).toContain('Automática');
    expect(h).toContain('Gerenciamento');
  });
  it('scheduled cancellation: renewal says it stops after the period', () => {
    const h = render('ready', { ...sub, cancelAtPeriodEnd: true });
    expect(h).toContain('Não renova após o período atual');
    expect(h).not.toContain('Automática');
  });
  it('subscription without period end: next charge not informed', () => {
    const h = render('ready', { ...sub, currentPeriodEnd: null });
    expect(h).toContain('Próxima cobrança');
    expect(h).toContain('Não informada');
  });
  it('lifetime: no renewal sections, manage explains there is no billing portal', () => {
    const h = render('ready', lifetime);
    expect(h).not.toContain('Dados da assinatura');
    expect(h).not.toContain('Automática');
    expect(h).toContain('Gerenciamento');
    expect(h).toContain('não há assinatura nem portal de cobrança');
  });
  it('history uses global Table and Badge, no inline style', () => {
    const h = hist({
      status: 'ready',
      data: [{ kind: 'purchase', planId: 'mensal', status: 'paid', date: '2026-12-01T10:00:00Z', refunded: true, disputed: false }],
    });
    expect(h).toContain('class="ui-table"');
    expect(h).toContain('ui-badge ui-badge--warning');
    expect(h).not.toContain('kp-billing-tag');
    expect(h).not.toContain('style=');
  });
  it('never prints an invented monetary value', () => {
    for (const ent of [sub, lifetime, inactive]) expect(render('ready', ent)).not.toMatch(/R\$\s?\d|\d+,\d{2}/);
  });
});

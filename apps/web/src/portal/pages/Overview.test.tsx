import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { planName, type DownloadCopy, type Entitlement, type LicenseInfo, type PaymentItem } from '../../lib/account';
import type { Remote } from '../useRemote';
import { bucketCopies, OverviewView, type OverviewViewProps } from './Overview';

const loading: Remote<never> = { status: 'loading' };
const unavailable: Remote<never> = { status: 'error', kind: 'server', retryable: true };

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
  license: { status: 'ready', data: license },
  downloads: { status: 'ready', data: [] },
  payments: { status: 'ready', data: [] },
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

const copies = (n: number): DownloadCopy[] => Array.from({ length: n }, (_, i) => ({ id: `KN-${i}`, planId: 'vitalicio', createdAt: '2026-12-01T10:00:00Z' }));

describe('Overview', () => {
  it('greets without inventing a name and lists quick links', () => {
    const h = render();
    expect(h).toContain('Olá');
    for (const to of ['/conta/downloads', '/conta/instalacao', '/conta/tutoriais', '/conta/assistente', '/conta/licenca', '/conta/suporte']) {
      expect(h).toContain(`href="${to}"`);
    }
  });

  it('greets by licensee when the license provides one', () => {
    const h = render({ license: { status: 'ready', data: { ...license, licensee: 'Maria Teste' } } });
    expect(h).toContain('Olá, Maria Teste');
  });

  it('renders exactly six summary cards with their titles', () => {
    const h = render({ payments: { status: 'ready', data: [] } });
    expect(h.match(/class="[^"]*\bkp-ov-card(?=[\s"])/g)).toHaveLength(6);
    for (const title of ['Produto', 'Licença', 'Cópias 24 h', 'Modalidade', 'Downloads', 'Último pagamento']) {
      expect(h).toContain(`aria-label="${title}"`);
    }
  });

  it('lifetime plan never says it renews', () => {
    const h = render();
    expect(h).toContain('Vitalícia');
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
    expect(h).toContain('Sem acesso ativo');
    expect(h).toContain('Inativo');
    expect(h).toContain('Nenhum acesso ativo para este e-mail.');
    expect(h).toContain('Ver planos');
  });

  it('shows the license counters from /me/license when ready', () => {
    const h = render();
    expect(h).toContain('2 de 5');
    expect(h).toContain('Última cópia: 01/12/2026');
    expect(h).toContain('<progress');
  });

  it('downloads card counts copies and shows 50+ at the cap', () => {
    expect(render({ downloads: { status: 'ready', data: copies(3) } })).toMatch(/kp-ov-card-value">3</);
    expect(render({ downloads: { status: 'ready', data: copies(50) } })).toMatch(/kp-ov-card-value">50\+</);
  });

  it('last payment card shows date without amount, or an honest empty state', () => {
    const payments: PaymentItem[] = [{ kind: 'purchase', planId: 'vitalicio', status: 'paid', date: '2026-11-01T10:00:00Z', refunded: false, disputed: false }];
    const h = render({ payments: { status: 'ready', data: payments } });
    expect(h).toContain('01/11/2026');
    expect(h).not.toContain('R$');
    expect(render()).toContain('Nenhum pagamento');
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
    expect(h).toContain('O serviço está com problemas agora.');
    expect(h).not.toContain('Indisponível no momento.');
    expect(h).not.toContain(' de ');
  });

  it('license failure keeps the Modalidade card (and entitlement cards) working', () => {
    const h = render({
      entitlement: subscription,
      license: { status: 'error', kind: 'timeout', retryable: true, retry: () => {} },
    });
    const modalidade = /aria-label="Modalidade">([\s\S]*?)<\/section>/.exec(h)?.[1] ?? '';
    expect(modalidade).toContain('Recorrente');
    expect(modalidade).not.toContain('demorou demais');
    const licenca = /aria-label="Licença">([\s\S]*?)<\/section>/.exec(h)?.[1] ?? '';
    expect(licenca).toContain('A consulta demorou demais.');
    expect(licenca).toContain('Tentar novamente');
  });

  it('notAvailable shows the plain text, no retry; non-retryable error has no retry', () => {
    const h = render({ license: { status: 'notAvailable' }, payments: { status: 'error', kind: 'forbidden', httpStatus: 403, retryable: false, retry: () => {} } });
    expect(h).toContain('Recurso ainda não disponível');
    expect(h).toContain('Você não tem permissão para ver isto.');
    expect(h).not.toContain('Tentar novamente');
  });

  it('entitlement failure is explained by its own kind', () => {
    const h = render({ status: 'unavailable', entitlement: null, entitlementError: { status: 'error', kind: 'network', retryable: true } });
    expect(h).toContain('Sem conexão com o servidor');
  });

  it('activity lists real payments and copies, newest first', () => {
    const payments: PaymentItem[] = [{ kind: 'purchase', planId: 'vitalicio', status: 'paid', date: '2026-11-01T10:00:00Z', refunded: false, disputed: false }];
    const h = render({
      payments: { status: 'ready', data: payments },
      downloads: { status: 'ready', data: [{ id: 'KN-ZZZ', planId: 'vitalicio', createdAt: '2026-12-01T10:00:00Z' }] },
    });
    expect(h).toContain(`Cópia gerada · ${planName('vitalicio')}`);
    expect(h).toContain(`Compra única · ${planName('vitalicio')}`);
    const activity = h.slice(h.indexOf('ov-activity'));
    expect(activity.indexOf('Cópia gerada')).toBeLessThan(activity.indexOf('Compra única'));
  });

  it('empty activity says so', () => {
    const h = render();
    expect(h).toContain('Nenhuma atividade ainda');
  });

  it('quick access is grouped by theme', () => {
    const h = render();
    for (const group of ['Baixar e instalar', 'Aprender', 'Conta e ajuda']) expect(h).toContain(group);
  });

  it('news uses the notice surface and is honest when empty', () => {
    const h = render();
    expect(h).toContain('kp-surface--notice');
    expect(h).toContain('Nenhum comunicado publicado');
  });

  it('uses kp-* classes, no Tailwind utilities and no inline style (CSP)', () => {
    const h = render();
    // The shared Button still carries its own utilities; the page markup must not use the removed ones.
    expect(h).not.toMatch(/class="[^"]*\b(text-muted|mt-6|mt-4|text-accent-text|kp-min)\b/);
    expect(h).not.toContain('style="');
  });
});

describe('bucketCopies', () => {
  it('counts copies per day, oldest first, ignoring out-of-range and invalid dates', () => {
    const now = Date.parse('2026-12-10T12:00:00');
    const mk = (createdAt: string) => ({ createdAt }) as DownloadCopy;
    const r = bucketCopies([mk('2026-12-10T08:00:00'), mk('2026-12-10T09:00:00'), mk('2026-12-08T09:00:00'), mk('2026-11-01T09:00:00'), mk('x')], 3, now);
    expect(r).toEqual([1, 0, 2]);
  });
});

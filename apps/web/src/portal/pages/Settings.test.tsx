import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Settings } from './Settings';

const portal = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock('../usePortalData', () => ({ usePortalData: () => portal.current }));

const logged = { token: 't', status: 'ready', entitlement: null, logout: () => undefined, user: { status: 'loading', retry: () => undefined } };
const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <Settings />
    </MemoryRouter>,
  );

describe('Settings', () => {
  it('has a secondary nav with the 7 sections as anchors', () => {
    portal.current = logged;
    const h = render();
    expect(h).toContain('aria-label="Seções de configurações"');
    for (const id of ['profile', 'account', 'security', 'sessions', 'notifs', 'prefs', 'manage']) {
      expect(h).toContain(`href="#settings-${id}"`);
      expect(h).toContain(`id="settings-${id}"`);
    }
    expect(h.match(/aria-current="location"/g)).toHaveLength(1);
  });

  it('never invents the e-mail while it is loading or unavailable', () => {
    portal.current = logged;
    const h = render();
    expect(h).toContain('E-mail');
    expect(h).toContain('Carregando…');
    expect(h).not.toContain('@');
  });

  it('shows the e-mail the portal already loaded, without a second request', () => {
    portal.current = { ...logged, user: { status: 'ready', data: { email: 'cliente@exemplo.test' }, retry: () => undefined } };
    expect(render()).toContain('cliente@exemplo.test');
  });

  it('shows plan and mode from the entitlement', () => {
    portal.current = { ...logged, entitlement: { active: true, kind: 'lifetime', planId: 'vitalicio', currentPeriodEnd: null, cancelAtPeriodEnd: false } };
    const h = render();
    expect(h).toContain('Vitalício');
    expect(h).toContain('Vitalícia');
  });

  it('keeps the password change form when signed in', () => {
    portal.current = logged;
    const h = render();
    expect(h).toContain('Salvar senha');
  });

  it('offers to end other sessions through a confirmation modal, plus ending this one', () => {
    portal.current = logged;
    const h = render();
    expect(h).toMatch(/<button[^>]*>(?:<span[^>]*>)?Encerrar outras sessões/);
    expect(h).toMatch(/<button[^>]*>(?:<span[^>]*>)?Encerrar sessão/);
    expect(h).toContain('<dialog');
    expect(h).toContain('Encerrar outras sessões?');
  });

  it('preferences expose the real menu collapse toggle', () => {
    portal.current = logged;
    const h = render();
    expect(h).toContain('Recolher menu');
    expect(h).toContain('Menu lateral: expandido');
  });

  it('marks notifications and account management as Em breve, with no destructive action', () => {
    portal.current = logged;
    const h = render();
    expect(h).toContain('Gerenciamento da conta');
    expect(h.match(/Em breve/g)?.length).toBeGreaterThanOrEqual(2);
    expect(h).not.toContain('Indisponível');
    expect(h).not.toMatch(/Excluir conta|Apagar conta/);
    expect(h).not.toMatch(/<input[^>]*type="checkbox"|<select|<input[^>]*type="radio"/);
  });
});

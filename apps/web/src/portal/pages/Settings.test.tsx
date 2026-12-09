import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Settings } from './Settings';

const portal = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock('../usePortalData', () => ({ usePortalData: () => portal.current }));

const logged = { token: 't', status: 'ready', entitlement: null, logout: () => undefined };

describe('Settings', () => {
  it('shows the e-mail as unavailable in the account section', () => {
    portal.current = logged;
    const h = renderToStaticMarkup(<Settings />);
    expect(h).toContain('E-mail');
    expect(h).toContain('Indisponível nesta sessão');
  });

  it('keeps the password change form when signed in', () => {
    portal.current = logged;
    const h = renderToStaticMarkup(<Settings />);
    expect(h).toContain('Alterar senha');
    expect(h).toContain('Salvar senha');
  });

  it('ends the current session from the sessions section', () => {
    portal.current = logged;
    const h = renderToStaticMarkup(<Settings />);
    expect(h).toContain('Sessões');
    expect(h).toMatch(/<button[^>]*>(?:<span[^>]*>)?Encerrar sessão/);
  });

  it('marks preferences and notifications as unavailable, with no decorative controls', () => {
    portal.current = logged;
    const h = renderToStaticMarkup(<Settings />);
    expect(h).toContain('Preferências');
    expect(h).toContain('Notificações');
    expect(h.match(/Indisponível nesta sessão/g)?.length).toBeGreaterThanOrEqual(3);
    expect(h).not.toMatch(/<input[^>]*type="checkbox"|<select|<input[^>]*type="radio"/);
  });
});

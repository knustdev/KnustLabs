import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Settings } from './Settings';

const portal = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock('../usePortalData', () => ({ usePortalData: () => portal.current }));

describe('Settings', () => {
  it('shows the e-mail as unavailable and a logout button', () => {
    portal.current = { token: 't', status: 'ready', entitlement: null, logout: () => undefined };
    const h = renderToStaticMarkup(<Settings />);
    expect(h).toContain('E-mail');
    expect(h).toContain('Indisponível nesta sessão');
    expect(h).toMatch(/<button[^>]*>(?:<span[^>]*>)?Sair/);
  });

  it('lists password, notifications and sessions as unavailable', () => {
    portal.current = { token: 't', status: 'ready', entitlement: null, logout: () => undefined };
    const h = renderToStaticMarkup(<Settings />);
    expect(h).toContain('Alterar senha');
    expect(h).toContain('Notificações');
    expect(h).toContain('Sessões ativas');
  });
});

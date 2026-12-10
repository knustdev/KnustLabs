import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { NotificationsPanel } from './NotificationsPanel';

describe('NotificationsPanel', () => {
  it('shows the empty message without items', () => {
    expect(renderToStaticMarkup(<NotificationsPanel />)).toContain('Nenhuma notificação');
    expect(renderToStaticMarkup(<NotificationsPanel items={[]} />)).toContain('Nenhuma notificação');
  });

  it('renders items with link, unread marker and pt-BR date', () => {
    const h = renderToStaticMarkup(
      <NotificationsPanel
        items={[
          { id: '1', type: 'aviso', title: 'Novo recurso', date: '2027-01-15T12:00:00Z', read: false, href: '/conta/tutoriais' },
          { id: '2', type: 'aviso', title: 'Lida', date: '2027-01-16T12:00:00Z', read: true },
        ]}
      />,
    );
    expect(h).not.toContain('Nenhuma notificação');
    expect(h).toContain('href="/conta/tutoriais"');
    expect(h).toContain('15/01/2027');
    expect(h.match(/Não lida/g)).toHaveLength(1);
  });

  it('omits the date when the stored value is not a valid date', () => {
    const h = renderToStaticMarkup(<NotificationsPanel items={[{ id: '3', type: 'aviso', title: 'Sem data', date: 'nao-e-data', read: true }]} />);
    expect(h).toContain('Sem data');
    expect(h).not.toContain('<time');
  });
});

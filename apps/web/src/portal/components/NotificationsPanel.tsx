export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  date: string;
  read: boolean;
  href?: string;
}

function formatDate(iso: string): string | null {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString('pt-BR');
}

/** Notification list, mounted in the topbar bell. Callers pass real items only (none today). */
export function NotificationsPanel({ items = [] }: { items?: NotificationItem[] }) {
  if (items.length === 0) {
    return (
      <section aria-label="Notificações">
        <p className="text-muted">Nenhuma notificação</p>
      </section>
    );
  }
  return (
    <section aria-label="Notificações">
      <ul className="grid gap-2">
        {items.map((n) => {
          const date = formatDate(n.date);
          return (
            <li key={n.id} className="flex flex-wrap items-baseline gap-x-3 text-sm">
              {n.href && /^(\/(?!\/)|https:\/\/)/.test(n.href) ? <a href={n.href}>{n.title}</a> : <span>{n.title}</span>}
              {!n.read && <span className="text-accent-text">Não lida</span>}
              {date && <time dateTime={n.date} className="text-muted">{date}</time>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

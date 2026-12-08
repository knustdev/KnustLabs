import type { ReactNode } from 'react';
import './components.css';

export type PortalStateVariant = 'loading' | 'empty' | 'error' | 'unavailable';

export function PortalState({
  variant,
  title,
  children,
  action,
}: {
  variant: PortalStateVariant;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const loading = variant === 'loading';
  const role = loading ? 'status' : variant === 'error' ? 'alert' : undefined;
  return (
    <section className={`pt-state pt-state-${variant}`} role={role} aria-busy={loading || undefined}>
      <h2 className="pt-state-title">{title}</h2>
      {loading && (
        <div className="pt-skeleton" aria-hidden="true">
          <span className="pt-skeleton-bar" />
          <span className="pt-skeleton-bar pt-skeleton-short" />
        </div>
      )}
      {children && <div className="pt-state-body">{children}</div>}
      {action && <div className="pt-state-action">{action}</div>}
    </section>
  );
}

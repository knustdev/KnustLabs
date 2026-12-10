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
    <section className={`kp-state kp-state-${variant}`} role={role} aria-busy={loading || undefined}>
      <h2 className="kp-state-title">{title}</h2>
      {loading && (
        <div className="kp-skeleton" aria-hidden="true">
          <span className="kp-skeleton-bar" />
          <span className="kp-skeleton-bar kp-skeleton-short" />
        </div>
      )}
      {children && <div className="kp-state-body">{children}</div>}
      {action && <div className="kp-state-action">{action}</div>}
    </section>
  );
}

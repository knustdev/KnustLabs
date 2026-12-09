import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import './components.css';

export type Crumb = { label: string; to?: string };

export function PageHeader({
  title,
  description,
  breadcrumb,
  context,
  actions,
  children,
}: {
  title: string;
  description?: string;
  breadcrumb?: Crumb[];
  context?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="kp-page-header">
      {breadcrumb?.length ? (
        <nav aria-label="Trilha de navegação">
          <ol className="kp-crumbs">
            {breadcrumb.map((c, i) => {
              const last = i === breadcrumb.length - 1;
              return (
                <li key={`${c.label}-${i}`} className="kp-crumb">
                  {c.to && !last ? <Link to={c.to}>{c.label}</Link> : <span aria-current={last ? 'page' : undefined}>{c.label}</span>}
                </li>
              );
            })}
          </ol>
        </nav>
      ) : null}
      <h1 className="kp-page-title">{title}</h1>
      {description && <p className="kp-page-desc">{description}</p>}
      {context && <div className="kp-page-context">{context}</div>}
      {actions && <div className="kp-page-actions">{actions}</div>}
      {children}
    </header>
  );
}

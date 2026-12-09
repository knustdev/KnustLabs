import { Link } from 'react-router-dom';
import { PORTAL_NAV } from '../nav';
import type { Crumb } from './PageHeader';
import './components.css';

export function humanizeSlug(slug: string): string {
  let s = slug;
  try {
    s = decodeURIComponent(slug);
  } catch {
    /* slug malformado: usa o texto cru */
  }
  s = s.replace(/[-_]+/g, ' ').trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : slug;
}

/** Inicio > Conta > pagina (> slug humanizado em /conta/tutoriais/:slug). */
export function buildCrumbs(pathname: string): Crumb[] {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const crumbs: Crumb[] = [{ label: 'Início', to: '/' }, { label: 'Conta', to: '/conta' }];
  if (path === '/conta' || !path.startsWith('/conta/')) return crumbs;
  const page = PORTAL_NAV.find((n) => n.to !== '/conta' && (path === n.to || path.startsWith(`${n.to}/`)));
  if (!page) return crumbs;
  crumbs.push({ label: page.label, to: page.to });
  const slug = path.slice(page.to.length + 1);
  if (page.to === '/conta/tutoriais' && slug && !slug.includes('/')) crumbs.push({ label: humanizeSlug(slug) });
  return crumbs;
}

export function Breadcrumbs({ pathname }: { pathname: string }) {
  const crumbs = buildCrumbs(pathname);
  const last = crumbs.length - 1;
  return (
    <nav aria-label="Localização" className="kp-topcrumbs">
      <ol className="kp-crumbs">
        {crumbs.map((c, i) => (
          <li key={`${c.label}-${i}`} className="kp-crumb">
            {c.to && i !== last ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

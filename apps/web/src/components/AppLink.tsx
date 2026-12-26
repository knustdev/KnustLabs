import { Link, useLocation, type LinkProps } from 'react-router-dom';

/** True when the link leaves the current page: only then a view transition makes sense. */
export function changesPage(to: LinkProps['to'], current: string): boolean {
  const target = typeof to === 'string' ? to.split(/[?#]/)[0] : to.pathname;
  return !!target && target !== current;
}

export function AppLink(props: LinkProps) {
  const { pathname } = useLocation();
  return <Link viewTransition={changesPage(props.to, pathname)} {...props} />;
}

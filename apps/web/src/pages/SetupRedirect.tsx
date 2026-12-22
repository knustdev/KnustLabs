import { Navigate, useLocation } from 'react-router-dom';

/** Target of the old `/` landing: same path under `/setup`, hash preserved. */
export function setupRedirectTarget(hash: string) {
  return { pathname: '/setup', hash };
}

export function SetupRedirect() {
  const { hash } = useLocation();
  return <Navigate to={setupRedirectTarget(hash)} replace />;
}

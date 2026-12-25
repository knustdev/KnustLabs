import { Suspense, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { legacySetupTarget } from '../content/labs';
import { useScrollToHash } from '../hooks/useScrollToHash';
import { LabsFooter } from './LabsFooter';
import { LabsHeader } from './LabsHeader';
import './labs-shell.css';
import './labs-hero.css';
import './labs-catalog.css';
import './labs-theme.css';

export function LabsLayout() {
  useScrollToHash();
  const { hash } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const target = legacySetupTarget(hash);
    if (target) navigate(target, { replace: true });
  }, [hash, navigate]);
  return (
    <div className="labs-home">
      <a href="#conteudo" className="skip-link">
        Ir para o conteúdo
      </a>
      <LabsHeader />
      <main id="conteudo" tabIndex={-1}>
        <Suspense fallback={<div className="lb-loading" role="status">Carregando…</div>}>
          <Outlet />
        </Suspense>
      </main>
      <LabsFooter />
    </div>
  );
}

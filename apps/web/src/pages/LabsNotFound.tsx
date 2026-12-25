import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { NotFound } from './NotFound';

/** Shared 404 for unknown /servicos/:slug and /projetos/:slug, rendered inside the Labs shell. */
export function LabsNotFound() {
  useDocumentTitle('Página não encontrada');
  return <NotFound />;
}

import { AppLink } from '../components/AppLink';
import { ShaderBackdrop } from '../components/ShaderBackdrop';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import '../labs/labs-close.css';

/** Shared 404 for the Labs routes (unknown /servicos/:slug, /projetos/:slug and any other path). Renders inside LabsLayout. */
export function LabsNotFound() {
  useDocumentTitle('Página não encontrada');
  return (
    <section className="lb-section lb-notfound" aria-labelledby="nao-encontrada-titulo">
      <ShaderBackdrop />
      <div className="lb-section-inner lb-notfound-inner">
        <p className="lb-eyebrow">Erro 404</p>
        <h1 id="nao-encontrada-titulo" className="lb-h2">Página não encontrada</h1>
        <p className="lb-lede">O endereço não existe ou foi movido.</p>
        <div className="lb-actions">
          <AppLink to="/" className="lb-btn lb-btn-light">Voltar ao início</AppLink>
        </div>
      </div>
    </section>
  );
}

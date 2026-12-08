import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <section className="mx-auto max-w-2xl px-6 py-24">
      <p className="text-sm tracking-[0.18em] text-muted uppercase">Erro 404</p>
      <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight">Página não encontrada</h1>
      <p className="mt-6 text-muted">O endereço não existe ou foi movido.</p>
      <Link to="/" className="mt-10 inline-block text-sm text-accent-text underline underline-offset-4">
        Voltar ao início
      </Link>
    </section>
  );
}

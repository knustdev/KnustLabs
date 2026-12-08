import { Link } from 'react-router-dom';

const DOCS = {
  termos: { title: 'Termos de uso', doc: 'Os termos de uso' },
  privacidade: { title: 'Política de privacidade', doc: 'A política de privacidade' },
  cancelamento: { title: 'Política de cancelamento', doc: 'A política de cancelamento' },
  reembolso: { title: 'Política de reembolso', doc: 'A política de reembolso' },
} as const;

export function Legal({ kind }: { kind: keyof typeof DOCS }) {
  const { title, doc } = DOCS[kind];
  return (
    <article className="mx-auto max-w-2xl px-6 py-24">
      <h1 className="font-serif text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-6 text-muted">
        {doc} do Knust AI Setup está pendente de definição pela Knust Labs e será publicada antes da abertura das vendas. Enquanto isso, nenhuma condição aqui descrita vale como compromisso.
      </p>
      <Link to="/" className="mt-10 inline-block text-sm text-accent-text underline underline-offset-4">
        Voltar ao início
      </Link>
    </article>
  );
}

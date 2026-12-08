import { Link } from 'react-router-dom';
import './checkout.css';

function Result({ label, title, children }: { label: string; title: string; children: string }) {
  return (
    <div className="kc-result">
    <section className="kc-result-card" aria-labelledby="checkout-result-title">
      <p className="text-sm tracking-[0.18em] text-muted uppercase">{label}</p>
      <h1 id="checkout-result-title" className="mt-3 font-serif text-4xl font-semibold tracking-tight">
        {title}
      </h1>
      <p className="mt-6 text-muted" role="status">
        {children}
      </p>
      <Link to="/" className="mt-10 inline-block text-sm text-accent-text underline underline-offset-4">
        Voltar ao início
      </Link>
    </section>
    </div>
  );
}

/** Return from Stripe. Grants nothing: access is released only after the webhook confirms the payment. */
export function CheckoutSuccess() {
  return (
    <Result label="Pagamento" title="Pagamento recebido">
      Estamos confirmando o seu pagamento. Alguns meios, como Pix, podem levar alguns minutos. O acesso é liberado
      somente depois da confirmação.
    </Result>
  );
}

export function CheckoutCancel() {
  return (
    <Result label="Pagamento" title="Pagamento cancelado">
      Nenhuma cobrança foi feita. Você pode escolher um plano novamente quando quiser.
    </Result>
  );
}

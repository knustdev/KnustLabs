import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { claimAccount, MIN_PASSWORD } from '../lib/auth';
import './checkout.css';

function Result({ label, title, children, account = false, claim }: { label: string; title: string; children: string; account?: boolean; claim?: string | null }) {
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
      {claim && <ClaimForm sessionId={claim} />}
      {account && (
        <p className="mt-6 text-sm">
          <Link to="/entrar" className="text-accent-text underline underline-offset-4">
            Entrar na minha conta
          </Link>{' '}
          para acompanhar a confirmação.
        </p>
      )}
      <Link to="/" className="mt-10 inline-block text-sm text-accent-text underline underline-offset-4">
        Voltar ao início
      </Link>
    </section>
    </div>
  );
}

function ClaimForm({ sessionId }: { sessionId: string }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (password.length < MIN_PASSWORD) return setError(`A senha precisa ter ao menos ${MIN_PASSWORD} caracteres.`);
    setBusy(true);
    setError(null);
    const r = await claimAccount(sessionId, password);
    if (r.ok) setDone(true);
    else setError(r.message);
    setBusy(false);
  };

  if (done)
    return (
      <p className="mt-6 text-sm" role="status">
        Conta criada.{' '}
        <Link to="/entrar" className="text-accent-text underline underline-offset-4">
          Entrar
        </Link>{' '}
        com o e-mail da compra e a senha escolhida.
      </p>
    );
  return (
    <form onSubmit={(e) => void submit(e)} className="mt-6 grid gap-4">
      <label className="grid gap-2 text-sm text-muted">
        Crie uma senha para a sua conta
        <input
          type="password"
          required
          minLength={MIN_PASSWORD}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-full border border-line bg-surface px-5 py-3 text-fg outline-none focus-visible:border-accent"
        />
      </label>
      <Button type="submit" size="lg" loading={busy}>
        Criar conta
      </Button>
      {error && (
        <p role="alert" className="text-sm text-[color:var(--k-danger)]">
          {error}
        </p>
      )}
    </form>
  );
}

/** Return from Stripe. Grants nothing: access is released only after the webhook confirms the payment. */
export function CheckoutSuccess() {
  const claim = useSearchParams()[0].get('session_id');
  useEffect(() => {
    if (claim) window.history.replaceState(null, '', window.location.pathname);
  }, [claim]);
  return (
    <Result label="Pagamento" title="Pagamento recebido" account claim={claim}>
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

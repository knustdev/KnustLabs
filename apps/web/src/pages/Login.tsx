import { useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from '../components/Button';
import { sendMagicLink, type LoginNotice } from '../lib/auth';
import './checkout.css';

const NOTICES: Record<LoginNotice, string> = {
  link: 'Esse link é inválido ou já foi usado. Peça um novo link e abra-o uma única vez, no mesmo navegador.',
  session: 'Sua sessão expirou ou não foi reconhecida. Entre novamente.',
};

export function Login() {
  const notice = (useLocation().state as { notice?: LoginNotice } | null)?.notice;
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const r = await sendMagicLink(email.trim().toLowerCase());
    if (r.ok) setSent(true);
    else setError(r.message);
    setBusy(false);
  };

  return (
    <div className="kc-result">
      <section className="kc-result-card" aria-labelledby="login-title">
        <p className="text-sm tracking-[0.18em] text-muted uppercase">Minha conta</p>
        <h1 id="login-title" className="mt-3 font-serif text-4xl font-semibold tracking-tight">
          Entrar
        </h1>
        {notice && !sent && (
          <p role="alert" className="mt-6 text-sm text-[color:var(--k-danger)]">
            {NOTICES[notice]}
          </p>
        )}
        {sent ? (
          <p className="mt-6 text-muted" role="status">
            Enviamos um link de acesso para <strong className="text-fg">{email}</strong>. Abra o e-mail e clique no
            link, uma única vez e no mesmo navegador. Use o mesmo e-mail da compra.
          </p>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="mt-6 grid gap-4">
            <label className="grid gap-2 text-sm text-muted">
              E-mail da compra
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-full border border-line bg-surface px-5 py-3 text-fg outline-none focus-visible:border-accent"
              />
            </label>
            <Button type="submit" size="lg" loading={busy}>
              Receber link de acesso
            </Button>
            {error && (
              <p role="alert" className="text-sm text-[color:var(--k-danger)]">
                {error}
              </p>
            )}
          </form>
        )}
      </section>
    </div>
  );
}

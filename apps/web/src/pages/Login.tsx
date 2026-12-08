import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { saveSession, signInWithPassword, type LoginNotice } from '../lib/auth';
import './checkout.css';

const NOTICES: Record<LoginNotice, string> = {
  link: 'Esse link é inválido ou já foi usado. Peça um novo link e abra-o uma única vez, no mesmo navegador.',
  session: 'Sua sessão expirou ou não foi reconhecida. Entre novamente.',
};

export function Login() {
  const notice = (useLocation().state as { notice?: LoginNotice } | null)?.notice;
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const r = await signInWithPassword(email.trim().toLowerCase(), password);
    if (r.ok) {
      saveSession(r.session);
      navigate('/conta', { replace: true });
      return;
    }
    setError(r.message);
    setBusy(false);
  };

  return (
    <div className="kc-result">
      <section className="kc-result-card" aria-labelledby="login-title">
        <p className="text-sm tracking-[0.18em] text-muted uppercase">Minha conta</p>
        <h1 id="login-title" className="mt-3 font-serif text-4xl font-semibold tracking-tight">
          Entrar
        </h1>
        {notice && (
          <p role="alert" className="mt-6 text-sm text-[color:var(--k-danger)]">
            {NOTICES[notice]}
          </p>
        )}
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
          <label className="grid gap-2 text-sm text-muted">
            Senha
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-full border border-line bg-surface px-5 py-3 text-fg outline-none focus-visible:border-accent"
            />
          </label>
          <Button type="submit" size="lg" loading={busy}>
            Entrar
          </Button>
          {error && (
            <p role="alert" className="text-sm text-[color:var(--k-danger)]">
              {error}
            </p>
          )}
        </form>
        <p className="mt-6 text-sm text-muted">
          Ainda não tem conta? Ela é criada ao final da compra.{' '}
          <Link to="/#planos" className="text-accent-text underline underline-offset-4">
            Criar conta escolhendo um plano
          </Link>
        </p>
      </section>
    </div>
  );
}

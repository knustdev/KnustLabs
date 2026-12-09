import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Container } from '../components/Container';
import { KnustMark } from '../components/Logo';
import { Field } from '../components/Field';
import { Notice } from '../components/Notice';
import { Eyebrow, Heading, TextLink } from '../components/Typography';
import { saveSession, sendPasswordReset, signInWithPassword, type LoginNotice } from '../lib/auth';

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

  const [info, setInfo] = useState<string | null>(null);

  const resetPassword = async () => {
    const addr = email.trim().toLowerCase();
    setInfo(null);
    if (!addr) {
      setError('Digite o e-mail da compra para receber o link.');
      return;
    }
    setBusy(true);
    setError(null);
    const r = await sendPasswordReset(addr);
    if (r.ok) setInfo(r.message);
    else setError(r.message);
    setBusy(false);
  };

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
    <div className="site-page site-page--center">
      <Container>
        <div className="login-split">
        <aside className="login-aside" aria-hidden="true">
          <KnustMark className="login-aside-mark" />
          <p className="login-aside-title">Sua conta Knust Labs.</p>
          <ul>
            <li>Downloads do pacote</li>
            <li>Licença e dispositivos</li>
            <li>Assinatura e pagamentos</li>
          </ul>
        </aside>
        <Card as="section" aria-labelledby="login-title" className="login-card">
          <Eyebrow>Minha conta</Eyebrow>
          <Heading level={1} id="login-title">
            Entrar
          </Heading>
          {notice && (
            <Notice tone="error" className="mt-6">
              {NOTICES[notice]}
            </Notice>
          )}
          <form onSubmit={(e) => void submit(e)} className="site-stack site-stack--lg mt-6">
            <Field
              label="E-mail da compra"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Field
              label="Senha"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit" size="lg" loading={busy}>
              Entrar
            </Button>
            {error && <Notice tone="error">{error}</Notice>}
          </form>
          <p className="mt-4 text-sm text-muted">
            Esqueceu a senha, ou comprou com um e-mail que já tinha conta?{' '}
            <button type="button" className="underline" onClick={() => void resetPassword()} disabled={busy}>
              Enviar link para definir a senha
            </button>
            . Digite o e-mail acima antes.
          </p>
          {info && (
            <Notice tone="info" className="mt-4">
              {info}
            </Notice>
          )}
          <p className="mt-6 text-sm text-muted">
            Ainda não tem conta? Ela é criada ao final da compra.{' '}
            <TextLink to="/#planos">Criar conta escolhendo um plano</TextLink>
          </p>
        </Card>
        </div>
      </Container>
    </div>
  );
}

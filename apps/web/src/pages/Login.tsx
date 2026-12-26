import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Container } from '../components/Container';
import { KnustMark } from '../components/Logo';
import { Field } from '../components/Field';
import { Notice } from '../components/Notice';
import { ShaderBackdrop } from '../components/ShaderBackdrop';
import { Eyebrow, Heading, TextLink } from '../components/Typography';
import { saveSession, sendPasswordReset, signInWithPassword, type LoginNotice } from '../lib/auth';
import './login.css';

const PERKS = [
  { title: 'Downloads do pacote', text: 'Baixe o Knust AI Setup quando quiser.' },
  { title: 'Licença', text: 'Veja o estado do seu acesso.' },
  { title: 'Assinatura e pagamentos', text: 'Histórico e gestão pelo portal seguro.' },
] as const;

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
  const [show, setShow] = useState(false);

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
    <div className="site-page site-page--center auth-page">
      <ShaderBackdrop />
      <Container>
        <div className="login-split" data-enter="1">
        <aside className="login-aside lg-aside" aria-label="O que você acessa na sua conta">
          <KnustMark className="login-aside-mark lg-mark" />
          <p className="login-aside-title">Sua conta Knust Labs.</p>
          <ul className="lg-perks">
            {PERKS.map((p) => (
              <li key={p.title} className="lg-perk">
                <span className="lg-perk-dot" aria-hidden="true" />
                <span>
                  <strong>{p.title}</strong>
                  <small>{p.text}</small>
                </span>
              </li>
            ))}
          </ul>
        </aside>
        <Card as="section" aria-labelledby="login-title" className="login-card lg-card">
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
            <div className="lg-pass">
              <Field
                label="Senha"
                type={show ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" className="lg-eye" aria-pressed={show} onClick={() => setShow((v) => !v)}>
                {show ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
            <Button type="submit" size="lg" loading={busy} className="lg-submit">
              Entrar na minha conta
            </Button>
            <p className="lg-trust">Conexão protegida. Sua senha nunca é exibida a ninguém da Knust Labs.</p>
            {error && <Notice tone="error">{error}</Notice>}
          </form>
          <p className="mt-4 type-desc text-muted">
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
          <p className="mt-6 type-desc text-muted">
            Ainda não tem conta? Ela é criada ao final da compra.{' '}
            <TextLink to="/setup#planos" className="lg-cta">Criar conta escolhendo um plano →</TextLink>
          </p>
        </Card>
        </div>
      </Container>
    </div>
  );
}

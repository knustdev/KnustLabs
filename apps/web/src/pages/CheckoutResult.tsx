import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Container } from '../components/Container';
import { Field } from '../components/Field';
import { Notice } from '../components/Notice';
import { ShaderBackdrop } from '../components/ShaderBackdrop';
import { Eyebrow, Heading, TextLink } from '../components/Typography';
import { claimAccount, MIN_PASSWORD } from '../lib/auth';
import './checkout.css';

function Result({ label, title, children, account = false, claim }: { label: string; title: string; children: string; account?: boolean; claim?: string | null }) {
  return (
    <div className="site-page site-page--center auth-page">
      <ShaderBackdrop />
      <Container>
        <Card as="section" aria-labelledby="checkout-result-title" className="site-narrow cr-card" data-enter="1" data-result={account ? 'pending' : 'closed'}>
          <Eyebrow>{label}</Eyebrow>
          <Heading level={1} id="checkout-result-title">
            {title}
          </Heading>
          <p className="mt-6 text-muted" role="status">
            {children}
          </p>
          {claim && <ClaimForm sessionId={claim} />}
          {account && (
            <p className="mt-6 type-desc">
              <TextLink to="/entrar">Entrar na minha conta</TextLink> para acompanhar a confirmação.
            </p>
          )}
          <p className="site-back mt-10">
            <TextLink to="/">Voltar ao início</TextLink>
          </p>
        </Card>
      </Container>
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
      <p className="mt-6 type-desc" role="status">
        Conta criada. <TextLink to="/entrar">Entrar</TextLink> com o e-mail da compra e a senha escolhida.
      </p>
    );
  return (
    <form onSubmit={(e) => void submit(e)} className="site-stack site-stack--lg mt-6">
      <Field
        label="Crie uma senha para a sua conta"
        type="password"
        required
        minLength={MIN_PASSWORD}
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Button type="submit" size="lg" loading={busy}>
        Criar conta
      </Button>
      {error && <Notice tone="error">{error}</Notice>}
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

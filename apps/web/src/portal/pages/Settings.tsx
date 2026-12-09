import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Notice } from '../../components/Notice';
import { MIN_PASSWORD, updatePassword } from '../../lib/auth';
import { PageHeader } from '../components/PageHeader';
import { UnavailableCard } from '../components/UnavailableCard';
import { usePortalData } from '../usePortalData';

function ChangePassword({ token }: { token: string }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setResult(null);
    const r = await updatePassword(token, password);
    setResult(r.ok ? { ok: true, message: 'Senha definida. Use-a na próxima vez que entrar.' } : r);
    if (r.ok) setPassword('');
    setBusy(false);
  };

  return (
    <section className="kp-card mt-6" aria-labelledby="pw-title">
      <h2 id="pw-title" className="text-base font-semibold text-fg">
        Alterar senha
      </h2>
      <form onSubmit={(e) => void submit(e)} className="site-stack mt-4">
        <Field
          label={`Nova senha (mínimo ${MIN_PASSWORD} caracteres)`}
          type="password"
          required
          minLength={MIN_PASSWORD}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" loading={busy}>
          Salvar senha
        </Button>
        {result && <Notice tone={result.ok ? 'success' : 'error'}>{result.message}</Notice>}
      </form>
    </section>
  );
}

export function Settings() {
  const { logout, token } = usePortalData();
  return (
    <>
      <PageHeader title="Configurações" description="Dados da conta e sessão." />
      <section className="kp-card" aria-label="Conta">
        <dl className="grid gap-3 text-sm sm:grid-cols-[max-content_1fr] sm:gap-x-6">
          <dt className="text-muted">E-mail</dt>
          <dd className="text-fg">Indisponível nesta sessão</dd>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={logout}>
            Sair
          </Button>
        </div>
      </section>
      {token ? <ChangePassword token={token} /> : <UnavailableCard title="Alterar senha" />}
      <UnavailableCard title="Notificações" />
      <UnavailableCard title="Sessões ativas" />
    </>
  );
}

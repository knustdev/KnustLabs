import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Notice } from '../../components/Notice';
import { MIN_PASSWORD, updatePassword } from '../../lib/auth';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { usePortalData } from '../usePortalData';
import './Settings.css';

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
    <section className="kp-card" aria-labelledby="pw-title">
      <h2 id="pw-title" className="kp-settings-h2">
        Alterar senha
      </h2>
      <form onSubmit={(e) => void submit(e)} className="kp-settings-form">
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
      <div className="kp-settings-page">
        <section className="kp-card" aria-labelledby="settings-account">
          <h2 id="settings-account" className="kp-settings-h2">
            Conta
          </h2>
          <dl className="kp-settings-dl">
            <dt>E-mail</dt>
            <dd>Indisponível nesta sessão</dd>
          </dl>
        </section>
        {token ? (
          <ChangePassword token={token} />
        ) : (
          <PortalState variant="unavailable" title="Alterar senha">
            <p>Não foi possível identificar sua sessão. Entre novamente.</p>
          </PortalState>
        )}
        <section className="kp-card" aria-labelledby="settings-sessions">
          <h2 id="settings-sessions" className="kp-settings-h2">
            Sessões
          </h2>
          <p className="kp-settings-note">Encerrar sessão desconecta este navegador. Listar outras sessões está indisponível.</p>
          <div className="kp-settings-actions">
            <Button variant="secondary" onClick={logout}>
              Encerrar sessão
            </Button>
          </div>
        </section>
        <section className="kp-card" aria-labelledby="settings-prefs">
          <h2 id="settings-prefs" className="kp-settings-h2">
            Preferências
          </h2>
          <p className="kp-settings-note">Indisponível nesta sessão.</p>
        </section>
        <section className="kp-card" aria-labelledby="settings-notifs">
          <h2 id="settings-notifs" className="kp-settings-h2">
            Notificações
          </h2>
          <p className="kp-settings-note">Indisponível nesta sessão.</p>
        </section>
      </div>
    </>
  );
}

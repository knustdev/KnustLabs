import { useEffect, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Modal } from '../../components/Modal';
import { Notice } from '../../components/Notice';
import { fetchLicense, planName } from '../../lib/account';
import { clearSession, MIN_PASSWORD, signOutOthers, updatePassword } from '../../lib/auth';
import { readCollapsed, writeCollapsed } from '../collapse';
import { PageHeader } from '../components/PageHeader';
import { ErrorState } from '../../components/ErrorState';
import { RemoteFallback, remoteMessage } from '../components/RemoteFallback';
import { PortalState } from '../components/PortalState';
import { UnavailableCard } from '../components/UnavailableCard';
import { usePortalData } from '../usePortalData';
import { useRemote, type Remote } from '../useRemote';
import './Settings.css';
import { isMotionPaused } from '../../lib/motion';

const SECTIONS = [
  { id: 'settings-profile', label: 'Perfil' },
  { id: 'settings-account', label: 'Conta' },
  { id: 'settings-security', label: 'Segurança' },
  { id: 'settings-sessions', label: 'Sessões' },
  { id: 'settings-notifs', label: 'Notificações' },
  { id: 'settings-prefs', label: 'Preferências' },
  { id: 'settings-manage', label: 'Gerenciamento da conta' },
] as const;

function SectionNav() {
  const [active, setActive] = useState<string>(SECTIONS[0].id);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) seen.add(e.target.id);
          else seen.delete(e.target.id);
        }
        const first = SECTIONS.find((s) => seen.has(s.id));
        if (first) setActive(first.id);
      },
      { rootMargin: '-10% 0px -70% 0px' },
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  const go = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: isMotionPaused() ? 'auto' : 'smooth', block: 'start' });
    setActive(id);
  };

  return (
    <nav className="kp-settings-nav" aria-label="Seções de configurações">
      <ul>
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`} aria-current={active === s.id ? 'location' : undefined} onClick={(e) => go(e, s.id)}>
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Section({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return (
    <section id={id} className="kp-settings-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="kp-settings-h2">
        {title}
      </h2>
      <p className="kp-settings-note">{description}</p>
      {children}
    </section>
  );
}

function Profile({ token }: { token: string }) {
  const { user } = usePortalData();
  // A consulta é do portal inteiro: uma falha anterior é refeita ao abrir esta página.
  useEffect(() => {
    if (user.status === 'error') user.retry();
  }, []);
  const license = useRemote(fetchLicense, token);
  const email = user.status === 'ready' ? user.data.email : null;
  const licensee = license.status === 'ready' ? license.data.licensee : null;
  // Carregando, ou o motivo real da falha (nunca um texto genérico).
  const why = (r: Remote<unknown>) => (r.status === 'loading' ? 'Carregando…' : r.status === 'ready' ? null : remoteMessage(r));
  return (
    <dl className="kp-settings-dl">
      <dt>E-mail</dt>
      <dd>{email ?? why(user)}</dd>
      <dt>Licenciado</dt>
      <dd>{licensee ?? why(license)}</dd>
    </dl>
  );
}

function AccountInfo() {
  const { status, entitlement, entitlementError, retry } = usePortalData();
  if (status === 'loading') return <PortalState variant="loading" title="Carregando dados da conta" />;
  if (!entitlement)
    return (
      entitlementError ? (
        <RemoteFallback remote={entitlementError} title="Conta" errorTitle="Não foi possível carregar sua conta" onRetry={retry} />
      ) : (
        <ErrorState title="Não foi possível carregar sua conta" message="Tente novamente em instantes." />
      )
    );
  const mode = entitlement.kind === 'subscription' ? 'Assinatura' : entitlement.kind === 'lifetime' ? 'Vitalícia' : null;
  return (
    <dl className="kp-settings-dl">
      <dt>Plano</dt>
      <dd>{entitlement.active ? planName(entitlement.planId) : 'Nenhum plano ativo'}</dd>
      <dt>Modalidade</dt>
      <dd>{entitlement.active && mode ? mode : 'Nenhuma modalidade vigente'}</dd>
    </dl>
  );
}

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
    <form onSubmit={(e) => void submit(e)} className="kp-settings-form" aria-label="Alterar senha">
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
  );
}

function Sessions({ token, logout }: { token: string; logout: () => void }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    const r = await signOutOthers(token);
    setBusy(false);
    if (!r.ok && r.unauthorized) {
      clearSession();
      navigate('/entrar', { replace: true, state: { notice: 'session' } });
      return;
    }
    setOpen(false);
    setResult(r.ok ? { ok: true, message: 'Outras sessões encerradas. Este navegador continua conectado.' } : r);
  };

  return (
    <>
      <p className="kp-settings-note">Este navegador é a sessão atual. A lista de dispositivos não está disponível.</p>
      <div className="kp-settings-actions">
        <Button variant="secondary" onClick={() => { setResult(null); setOpen(true); }}>
          Encerrar outras sessões
        </Button>
        <Button variant="secondary" onClick={logout}>
          Encerrar sessão
        </Button>
      </div>
      {result && <Notice tone={result.ok ? 'success' : 'error'}>{result.message}</Notice>}
      <Modal
        open={open}
        onClose={() => !busy && setOpen(false)}
        title="Encerrar outras sessões?"
        description="Todos os outros navegadores e dispositivos conectados serão desconectados. Esta sessão continua ativa."
        footer={
          <div className="kp-settings-actions">
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
              Cancelar
            </Button>
            <Button loading={busy} onClick={() => void confirm()}>
              Encerrar outras sessões
            </Button>
          </div>
        }
      >
        <p className="kp-settings-note">Quem estiver usando outra sessão precisará entrar de novo.</p>
      </Modal>
    </>
  );
}

function Preferences() {
  const [collapsed, setCollapsed] = useState(() => readCollapsed());
  const toggle = () => {
    writeCollapsed(!collapsed);
    setCollapsed(!collapsed);
  };
  return (
    <>
      <p className="kp-settings-value">Menu lateral: {collapsed ? 'recolhido' : 'expandido'}</p>
      <div className="kp-settings-actions">
        <Button variant="secondary" onClick={toggle} aria-pressed={collapsed}>
          {collapsed ? 'Expandir menu' : 'Recolher menu'}
        </Button>
      </div>
      <p className="kp-settings-note">A preferência fica salva neste navegador e vale na próxima vez que o portal abrir.</p>
    </>
  );
}

export function Settings() {
  const { logout, token } = usePortalData();
  return (
    <>
      <PageHeader title="Configurações" description="Dados da conta, segurança e preferências." />
      <div className="kp-settings-layout">
        <SectionNav />
        <div className="kp-settings-page">
          <Section id="settings-profile" title="Perfil" description="Como sua conta é identificada.">
            {token ? <Profile token={token} /> : <p className="kp-settings-value">Não foi possível identificar sua sessão. Entre novamente.</p>}
          </Section>
          <Section id="settings-account" title="Conta" description="Plano e modalidade da sua licença.">
            <AccountInfo />
          </Section>
          <Section id="settings-security" title="Segurança" description="Defina uma nova senha para entrar.">
            {token ? (
              <ChangePassword token={token} />
            ) : (
              <PortalState variant="unavailable" title="Alterar senha">
                <p>Não foi possível identificar sua sessão. Entre novamente.</p>
              </PortalState>
            )}
          </Section>
          <Section id="settings-sessions" title="Sessões" description="Controle onde sua conta está conectada.">
            {token ? <Sessions token={token} logout={logout} /> : null}
          </Section>
          <Section id="settings-notifs" title="Notificações" description="Avisos por e-mail e no portal.">
            <UnavailableCard title="Preferências de notificação" description="Ainda não há opções de notificação para configurar." />
          </Section>
          <Section id="settings-prefs" title="Preferências" description="Ajustes de uso do portal neste navegador.">
            <Preferences />
          </Section>
          <Section id="settings-manage" title="Gerenciamento da conta" description="Exportação de dados e exclusão da conta.">
            <UnavailableCard title="Gerenciamento da conta" description="Exportar ou excluir a conta ainda não está disponível aqui. Fale com o suporte se precisar." />
          </Section>
        </div>
      </div>
    </>
  );
}

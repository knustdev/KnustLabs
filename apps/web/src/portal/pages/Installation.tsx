import { Link } from 'react-router-dom';
import { Tabs, type TabItem } from '../../components/Tabs';
import { AssistantDock } from '../assistant/AssistantDock';
import { Callout } from '../components/Callout';
import { CopyCommand } from '../components/CopyCommand';
import { PageHeader } from '../components/PageHeader';
import { INSTALL_TRACKS, UNDO_TEXT, type InstallTrack } from '../content/install';
import { useStoredList } from '../useStoredList';
import './Installation.css';

const storageKey = (track: string) => `knust.portal.install.${track}`;

function TrackPanel({ track }: { track: InstallTrack }) {
  const [done, setDone] = useStoredList(storageKey(track.id));
  const toggle = (id: string) => setDone(done.includes(id) ? done.filter((d) => d !== id) : [...done, id]);
  const count = track.steps.filter((s) => done.includes(s.id)).length;
  return (
    <>
      <div className="kp-install-progress" role="status">
        <p className="kp-install-progress-text">
          {count} de {track.steps.length} etapas
          <span className="kp-install-saved"> (salvo neste navegador)</span>
        </p>
        <progress className="kp-install-bar" value={count} max={track.steps.length} />
      </div>
      <ol className="kp-install-steps">
        {track.steps.map((s, i) => {
          const checked = done.includes(s.id);
          return (
            <li key={s.id} className={`kp-card kp-install-step${checked ? ' is-done' : ''}`}>
              <h3 className="kp-install-step-title">
                <span className="kp-install-num">{i + 1}</span> {s.title}
              </h3>
              <p className="kp-install-body">{s.body}</p>
              {s.tip ? <Callout tone="tip">{s.tip}</Callout> : null}
              {s.warning ? <Callout tone="alert">{s.warning}</Callout> : null}
              {s.commands?.map((c) => (
                <CopyCommand key={c.command} command={c.command} label={c.label} shell={c.shell} />
              ))}
              <label className="kp-install-check">
                <input type="checkbox" checked={checked} onChange={() => toggle(s.id)} />
                <span>Etapa concluída</span>
              </label>
            </li>
          );
        })}
      </ol>
      <section className="kp-card kp-install-errors" aria-labelledby={`kp-install-errors-${track.id}`}>
        <h2 id={`kp-install-errors-${track.id}`} className="kp-install-step-title">Soluções de erros</h2>
        <dl className="kp-install-error-list">
          {track.errors.map((e) => (
            <div key={e.title} className="kp-install-error">
              <dt>{e.title}</dt>
              <dd>{e.solution}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

export function Installation() {
  const tabs: TabItem[] = INSTALL_TRACKS.map((t) => ({ id: t.id, label: t.label, content: <TrackPanel track={t} /> }));
  return (
    <>
      <PageHeader title="Instalação" description="Passo a passo para instalar o Knust AI Setup." />
      <p className="kp-install-dl">
        Ainda não tem o pacote? <Link to="/conta/downloads">Baixe em Downloads</Link>.
      </p>
      <Tabs tabs={tabs} label="Trilha de instalação" />
      <section className="kp-card kp-install-undo" aria-labelledby="kp-install-undo-title">
        <h2 id="kp-install-undo-title" className="kp-install-step-title">Desfazer</h2>
        <p className="kp-install-body">{UNDO_TEXT}</p>
      </section>
      <AssistantDock />
    </>
  );
}

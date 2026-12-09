import { useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { AssistantDock } from '../assistant/AssistantDock';
import { CopyCommand } from '../components/CopyCommand';
import { PageHeader } from '../components/PageHeader';
import { INSTALL_TRACKS, UNDO_TEXT, type InstallTrack } from '../content/install';
import './Installation.css';

const storageKey = (track: string) => `knust.portal.install.${track}`;

export function readDone(track: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(track)) ?? '[]');
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeDone(track: string, done: string[]) {
  try {
    localStorage.setItem(storageKey(track), JSON.stringify(done));
  } catch {
    // Storage blocked: progress lasts only for this visit.
  }
}

function TrackPanel({ track }: { track: InstallTrack }) {
  const [done, setDone] = useState<string[]>(() => readDone(track.id));
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((d) => d !== id) : [...done, id];
    setDone(next);
    writeDone(track.id, next);
  };
  const count = track.steps.filter((s) => done.includes(s.id)).length;
  return (
    <div role="tabpanel" id={`kp-install-panel-${track.id}`} aria-labelledby={`kp-install-tab-${track.id}`} className="kp-install-panel">
      <p className="kp-install-progress" role="status">
        {count} de {track.steps.length} etapas
        <span className="kp-install-saved"> (salvo neste navegador)</span>
      </p>
      <ol className="kp-install-steps">
        {track.steps.map((s, i) => {
          const checked = done.includes(s.id);
          return (
            <li key={s.id} className={`kp-card kp-install-step${checked ? ' is-done' : ''}`}>
              <h3 className="kp-install-step-title">
                <span className="kp-install-num">{i + 1}</span> {s.title}
              </h3>
              <p className="kp-install-body">{s.body}</p>
              {s.warning ? <p className="kp-install-warning" role="note">{s.warning}</p> : null}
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
    </div>
  );
}

export function Installation() {
  const [active, setActive] = useState<InstallTrack['id']>('claude');
  const track = INSTALL_TRACKS.find((t) => t.id === active) ?? INSTALL_TRACKS[0]!;

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = INSTALL_TRACKS.findIndex((t) => t.id === active);
    const step = e.key === 'ArrowRight' ? 1 : -1;
    const next = INSTALL_TRACKS[(i + step + INSTALL_TRACKS.length) % INSTALL_TRACKS.length]!;
    setActive(next.id);
    document.getElementById(`kp-install-tab-${next.id}`)?.focus();
  };

  return (
    <>
      <PageHeader title="Instalação" description="Passo a passo para instalar o Knust AI Setup." />
      <p className="kp-install-dl">
        Ainda não tem o pacote? <Link to="/conta/downloads">Baixe em Downloads</Link>.
      </p>
      <div role="tablist" aria-label="Trilha de instalação" className="kp-install-tabs" onKeyDown={onKey}>
        {INSTALL_TRACKS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`kp-install-tab-${t.id}`}
            aria-selected={t.id === active}
            aria-controls={`kp-install-panel-${t.id}`}
            tabIndex={t.id === active ? 0 : -1}
            className="kp-install-tab ix-press"
            onClick={() => setActive(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <TrackPanel key={track.id} track={track} />
      <section className="kp-card kp-install-undo" aria-labelledby="kp-install-undo-title">
        <h2 id="kp-install-undo-title" className="kp-install-step-title">Desfazer</h2>
        <p className="kp-install-body">{UNDO_TEXT}</p>
      </section>
      <AssistantDock />
    </>
  );
}

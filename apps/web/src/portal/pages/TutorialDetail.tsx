import { useId } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../../components/Badge';
import { CopyCommand } from '../components/CopyCommand';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { VideoPlayer, readVideoProgress, saveVideoProgress } from '../components/VideoPlayer';
import {
  PLANNED_VIDEO_LABEL,
  TUTORIALS,
  getTutorial,
  plannedVideoFor,
  readingMinutes,
  type TutorialBlock,
} from '../content/tutorials';
import { useStoredList } from '../useStoredList';
import { TUTORIALS_DONE_KEY, categoryTitle } from './Tutorials';
import './Tutorials.css';

function Block({ b }: { b: TutorialBlock }) {
  switch (b.type) {
    case 'heading':
      return <h2>{b.text}</h2>;
    case 'paragraph':
      return <p>{b.text}</p>;
    case 'list': {
      const Tag = b.ordered ? 'ol' : 'ul';
      return (
        <Tag>
          {b.items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </Tag>
      );
    }
    case 'command':
      return <CopyCommand command={b.command} label={b.label} shell={b.shell} />;
    case 'warning':
      return <p className="kp-tut-warning" role="note">{b.text}</p>;
  }
}

export function TutorialDetail() {
  const { slug = '' } = useParams();
  const tutorial = getTutorial(slug);
  const [done, setDone] = useStoredList(TUTORIALS_DONE_KEY);
  const progId = useId();

  if (!tutorial) {
    return (
      <PortalState
        variant="empty"
        title="Tutorial não encontrado"
        action={<Link to="/conta/tutoriais" className="kp-tut-back">Voltar para Tutoriais</Link>}
      >
        Não existe um tutorial com este endereço.
      </PortalState>
    );
  }

  const isDone = done.includes(tutorial.slug);
  const toggle = () => {
    const next = isDone ? done.filter((d) => d !== tutorial.slug) : [...done, tutorial.slug];
    setDone(next);
  };
  const next = tutorial.next ? getTutorial(tutorial.next) : undefined;
  const category = categoryTitle(tutorial.category);
  const siblings = TUTORIALS.filter((t) => t.category === tutorial.category);
  const siblingsDone = siblings.filter((t) => done.includes(t.slug)).length;
  const commands = tutorial.blocks.filter((b) => b.type === 'command').length;
  const planned = plannedVideoFor(tutorial.slug);
  const video = tutorial.video;

  return (
    <>
      <PageHeader title={tutorial.title} description={tutorial.description} />
      <Link to="/conta/tutoriais" className="kp-tut-back">Voltar para Tutoriais</Link>
      <p className="kp-tut-detail-meta">
        <span>{category}</span>
        <Badge tone={tutorial.level === 'Iniciante' ? 'success' : 'signal'}>{tutorial.level}</Badge>
        <span>{readingMinutes(tutorial)} min de leitura</span>
        {commands > 0 ? <span>{commands} {commands === 1 ? 'comando' : 'comandos'}</span> : null}
      </p>
      <section className="kp-surface kp-surface--status kp-tut-detail-progress" aria-labelledby={progId}>
        <h2 id={progId} className="kp-tut-section-title">Progresso em {category}</h2>
        <progress className="kp-tut-bar" max={siblings.length} value={siblingsDone} aria-labelledby={progId} />
        <p className="kp-tut-progress-text" role="status">{siblingsDone} de {siblings.length} concluídos (salvo neste navegador)</p>
      </section>

      {video ? (
        <VideoPlayer
          title={video.title}
          src={video.src}
          captions={video.captions}
          poster={video.poster}
          startAt={readVideoProgress(tutorial.slug)}
          onProgress={(s) => saveVideoProgress(tutorial.slug, s)}
        />
      ) : planned ? (
        <section className="kp-surface kp-surface--notice kp-tut-planned" aria-label={planned.title}>
          <strong>{planned.title}</strong>
          <p>{PLANNED_VIDEO_LABEL}</p>
        </section>
      ) : null}

      <article className="kp-surface kp-surface--main kp-tut-body">
        {tutorial.blocks.map((b, i) => (
          <Block key={i} b={b} />
        ))}
      </article>

      {tutorial.materials?.length ? (
        <aside className="kp-surface kp-surface--secondary kp-tut-materials" aria-label="Materiais">
          <h2 className="kp-tut-section-title">Materiais</h2>
          <ul>
            {tutorial.materials.map((m) => (
              <li key={m.to}><Link to={m.to} className="kp-tut-link">{m.label}</Link></li>
            ))}
          </ul>
        </aside>
      ) : null}

      <div className="kp-tut-actions">
        <button type="button" className="kp-tut-done-btn ix-press" aria-pressed={isDone} onClick={toggle}>
          Marcar como concluído
        </button>
        <span role="status">{isDone ? 'Concluído (salvo neste navegador)' : ''}</span>
        {next ? (
          <Link to={`/conta/tutoriais/${next.slug}`} className="kp-tut-next">Próxima etapa: {next.title}</Link>
        ) : null}
      </div>
    </>
  );
}

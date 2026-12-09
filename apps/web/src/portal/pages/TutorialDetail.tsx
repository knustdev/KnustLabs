import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CopyCommand } from '../components/CopyCommand';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { VideoPlayer, readVideoProgress, saveVideoProgress } from '../components/VideoPlayer';
import {
  PLANNED_VIDEO_LABEL,
  TUTORIAL_CATEGORIES,
  getTutorial,
  plannedVideoFor,
  readingMinutes,
  type TutorialBlock,
} from '../content/tutorials';
import { readTutorialsDone, writeTutorialsDone } from './Tutorials';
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
  const [done, setDone] = useState<string[]>(readTutorialsDone);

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
    writeTutorialsDone(next);
  };
  const next = tutorial.next ? getTutorial(tutorial.next) : undefined;
  const category = TUTORIAL_CATEGORIES.find((c) => c.id === tutorial.category)?.title ?? tutorial.category;
  const planned = plannedVideoFor(tutorial.slug);
  const video = tutorial.video;

  return (
    <>
      <PageHeader title={tutorial.title} description={tutorial.description} />
      <Link to="/conta/tutoriais" className="kp-tut-back">Voltar para Tutoriais</Link>
      <p className="kp-tut-detail-meta">
        <span>{category}</span>
        <span>{tutorial.level}</span>
        <span>{readingMinutes(tutorial)} min de leitura</span>
      </p>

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
        <section className="kp-card kp-tut-planned" aria-label={planned.title}>
          <strong>{planned.title}</strong>
          <p>{PLANNED_VIDEO_LABEL}</p>
        </section>
      ) : null}

      <article className="kp-card kp-tut-body">
        {tutorial.blocks.map((b, i) => (
          <Block key={i} b={b} />
        ))}
      </article>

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

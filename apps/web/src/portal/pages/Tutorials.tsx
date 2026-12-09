import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AssistantDock } from '../assistant/AssistantDock';
import { PageHeader } from '../components/PageHeader';
import {
  PLANNED_VIDEO_LABEL,
  TUTORIALS,
  TUTORIAL_CATEGORIES,
  plannedVideoFor,
  readingMinutes,
  type Tutorial,
  type TutorialLevel,
} from '../content/tutorials';
import './Tutorials.css';

export const TUTORIALS_DONE_KEY = 'knust.portal.tutorials.done';

export function readTutorialsDone(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(TUTORIALS_DONE_KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function writeTutorialsDone(done: string[]): void {
  try {
    localStorage.setItem(TUTORIALS_DONE_KEY, JSON.stringify(done));
  } catch {
    // Storage blocked: progress lasts only for this visit.
  }
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function matchesTutorial(t: Tutorial, query: string, level: TutorialLevel | 'todos'): boolean {
  if (level !== 'todos' && t.level !== level) return false;
  const q = fold(query.trim());
  return !q || fold(`${t.title} ${t.description}`).includes(q);
}

const LEVELS: (TutorialLevel | 'todos')[] = ['todos', 'Iniciante', 'Intermediário'];

function TutorialCard({ t, done }: { t: Tutorial; done: boolean }) {
  const category = TUTORIAL_CATEGORIES.find((c) => c.id === t.category)?.title ?? t.category;
  return (
    <li className={`kp-card kp-tut-card ix-lift${done ? ' is-done' : ''}`}>
      <p className="kp-tut-meta">
        <span>{category}</span>
        <span>{t.level}</span>
        <span>{readingMinutes(t)} min de leitura</span>
      </p>
      <h3 className="kp-tut-card-title">
        <Link to={`/conta/tutoriais/${t.slug}`} className="kp-tut-link">{t.title}</Link>
      </h3>
      <p className="kp-tut-desc">{t.description}</p>
      <p className="kp-tut-flags">
        <span className={`kp-tut-state${done ? ' is-done' : ''}`}>{done ? 'Concluído' : 'Não concluído'}</span>
        {plannedVideoFor(t.slug) ? <span className="kp-tut-video">{PLANNED_VIDEO_LABEL}</span> : null}
      </p>
    </li>
  );
}

export function Tutorials() {
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<TutorialLevel | 'todos'>('todos');
  const [done] = useState<string[]>(readTutorialsDone);

  const filtering = query.trim() !== '' || level !== 'todos';
  const visible = useMemo(() => TUTORIALS.filter((t) => matchesTutorial(t, query, level)), [query, level]);
  const doneCount = TUTORIALS.filter((t) => done.includes(t.slug)).length;

  return (
    <>
      <PageHeader
        title="Central de aprendizagem"
        description="Aprenda a configurar seu ambiente e aproveite todos os recursos do Knust AI Setup."
      />
      <section className="kp-card kp-tut-progress" aria-labelledby={`${searchId}-prog`}>
        <h2 id={`${searchId}-prog`} className="kp-tut-section-title">Seu progresso</h2>
        <progress className="kp-tut-bar" max={TUTORIALS.length} value={doneCount} aria-labelledby={`${searchId}-prog`} />
        <p className="kp-tut-progress-text" role="status">
          {doneCount} de {TUTORIALS.length} tutoriais concluídos
          <span className="kp-tut-saved"> (salvo neste navegador)</span>
        </p>
      </section>

      <form className="kp-tut-filters" role="search" aria-label="Filtrar tutoriais" onSubmit={(e) => e.preventDefault()}>
        <label className="kp-tut-field" htmlFor={`${searchId}-q`}>
          <span>Buscar tutorial</span>
          <input
            id={`${searchId}-q`}
            type="search"
            className="kp-tut-input"
            value={query}
            placeholder="Título ou descrição"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="kp-tut-field" htmlFor={`${searchId}-l`}>
          <span>Nível</span>
          <select id={`${searchId}-l`} className="kp-tut-input" value={level} onChange={(e) => setLevel(e.target.value as TutorialLevel | 'todos')}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>{l === 'todos' ? 'Todos os níveis' : l}</option>
            ))}
          </select>
        </label>
      </form>
      <p className="kp-tut-count" role="status">
        {filtering ? `${visible.length} ${visible.length === 1 ? 'tutorial encontrado' : 'tutoriais encontrados'}` : ''}
      </p>

      {filtering && visible.length === 0 ? (
        <p className="kp-tut-none">Nenhum tutorial corresponde ao filtro.</p>
      ) : (
        TUTORIAL_CATEGORIES.map((c) => {
          const items = visible.filter((t) => t.category === c.id);
          const hasAny = TUTORIALS.some((t) => t.category === c.id);
          if (filtering && items.length === 0) return null;
          return (
            <section key={c.id} className="kp-tut-category" aria-labelledby={`${searchId}-${c.id}`}>
              <h2 id={`${searchId}-${c.id}`} className="kp-tut-section-title">{c.title}</h2>
              {hasAny ? (
                <ul className="kp-tut-grid">
                  {items.map((t) => (
                    <TutorialCard key={t.slug} t={t} done={done.includes(t.slug)} />
                  ))}
                </ul>
              ) : (
                <p className="kp-tut-soon">Em breve. Ainda não há tutorial publicado nesta categoria.</p>
              )}
            </section>
          );
        })
      )}
      <AssistantDock />
    </>
  );
}

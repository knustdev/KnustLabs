import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge';
import { AssistantDock } from '../assistant/AssistantDock';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import {
  PLANNED_VIDEOS,
  PLANNED_VIDEO_LABEL,
  TUTORIALS,
  TUTORIAL_CATEGORIES,
  getTutorial,
  readingMinutes,
  type Tutorial,
  type TutorialLevel,
} from '../content/tutorials';
import { useStoredList } from '../useStoredList';
import './Tutorials.css';

export const TUTORIALS_DONE_KEY = 'knust.portal.tutorials.done';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export type LevelFilter = TutorialLevel | 'todos';
export type CategoryFilter = string | 'todas';

export function matchesTutorial(
  t: Tutorial,
  query: string,
  level: LevelFilter,
  category: CategoryFilter = 'todas',
): boolean {
  if (level !== 'todos' && t.level !== level) return false;
  if (category !== 'todas' && t.category !== category) return false;
  const q = fold(query.trim());
  return !q || fold(`${t.title} ${t.description}`).includes(q);
}

const LEVELS: LevelFilter[] = ['todos', 'Iniciante', 'Intermediário'];
export const categoryTitle = (id: string) => TUTORIAL_CATEGORIES.find((c) => c.id === id)?.title ?? id;
const levelTone = (l: TutorialLevel) => (l === 'Iniciante' ? 'success' : 'signal');

function Meta({ t }: { t: Tutorial }) {
  return (
    <p className="kp-tut-meta">
      <Badge tone={levelTone(t.level)}>{t.level}</Badge>
      <span>{readingMinutes(t)} min de leitura</span>
    </p>
  );
}

function Featured({ t, label, done }: { t: Tutorial; label: string; done: boolean }) {
  return (
    <li className="kp-surface kp-surface--instruction kp-tut-featured ix-lift">
      <p className="kp-tut-kicker">
        <Badge tone="warning">{PLANNED_VIDEO_LABEL}</Badge>
      </p>
      <h3 className="kp-tut-featured-title">
        <Link to={`/conta/tutoriais/${t.slug}`} className="kp-tut-link">{t.title}</Link>
      </h3>
      <p className="kp-tut-desc">{t.description}</p>
      <p className="kp-tut-video-title">{label}</p>
      <Meta t={t} />
      <p className="kp-tut-flags">
        <span className={`kp-tut-state${done ? ' is-done' : ''}`}>{done ? 'Concluído' : 'Não concluído'}</span>
      </p>
    </li>
  );
}

function LeadCard({ t, done }: { t: Tutorial; done: boolean }) {
  return (
    <li className={`kp-surface kp-surface--main kp-tut-lead ix-lift${done ? ' is-done' : ''}`}>
      <Meta t={t} />
      <h3 className="kp-tut-lead-title">
        <Link to={`/conta/tutoriais/${t.slug}`} className="kp-tut-link">{t.title}</Link>
      </h3>
      <p className="kp-tut-desc">{t.description}</p>
      <p className="kp-tut-flags">
        <span className={`kp-tut-state${done ? ' is-done' : ''}`}>{done ? 'Concluído' : 'Não concluído'}</span>
      </p>
    </li>
  );
}

function RowCard({ t, done }: { t: Tutorial; done: boolean }) {
  return (
    <li className={`kp-surface kp-surface--secondary kp-tut-row${done ? ' is-done' : ''}`}>
      <h3 className="kp-tut-row-title">
        <Link to={`/conta/tutoriais/${t.slug}`} className="kp-tut-link">{t.title}</Link>
      </h3>
      <Meta t={t} />
      <p className="kp-tut-desc">{t.description}</p>
      <span className={`kp-tut-state${done ? ' is-done' : ''}`}>{done ? 'Concluído' : 'Não concluído'}</span>
    </li>
  );
}

export function Tutorials() {
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<LevelFilter>('todos');
  const [category, setCategory] = useState<CategoryFilter>('todas');
  const [done] = useStoredList(TUTORIALS_DONE_KEY);

  const filtering = query.trim() !== '' || level !== 'todos' || category !== 'todas';
  const visible = useMemo(() => TUTORIALS.filter((t) => matchesTutorial(t, query, level, category)), [query, level, category]);
  const doneCount = TUTORIALS.filter((t) => done.includes(t.slug)).length;
  const clear = () => {
    setQuery('');
    setLevel('todos');
    setCategory('todas');
  };

  return (
    <>
      <PageHeader
        title="Central de aprendizagem"
        description="Aprenda a configurar seu ambiente e aproveite todos os recursos do Knust AI Setup."
      />
      <section className="kp-surface kp-surface--status kp-tut-progress" aria-labelledby={`${searchId}-prog`}>
        <h2 id={`${searchId}-prog`} className="kp-tut-section-title">Seu progresso</h2>
        <progress className="kp-tut-bar" max={TUTORIALS.length} value={doneCount} aria-labelledby={`${searchId}-prog`} />
        <p className="kp-tut-progress-text" role="status">
          {doneCount} de {TUTORIALS.length} tutoriais concluídos
          <span className="kp-tut-saved"> (salvo neste navegador)</span>
        </p>
      </section>

      <section className="kp-tut-section" aria-labelledby={`${searchId}-feat`}>
        <h2 id={`${searchId}-feat`} className="kp-tut-section-title">Destaques: instalação guiada</h2>
        <p className="kp-tut-section-desc">Os dois primeiros passos do pacote. Os vídeos ainda estão em produção; enquanto isso, siga o tutorial escrito.</p>
        <ul className="kp-tut-featured-grid">
          {PLANNED_VIDEOS.flatMap((v) => {
            const t = getTutorial(v.tutorialSlug);
            return t ? [<Featured key={v.id} t={t} label={v.title} done={done.includes(t.slug)} />] : [];
          })}
        </ul>
      </section>

      <form className="kp-surface kp-surface--secondary kp-tut-filters" role="search" aria-label="Filtrar tutoriais" onSubmit={(e) => e.preventDefault()}>
        <label className="kp-tut-field kp-tut-field-grow" htmlFor={`${searchId}-q`}>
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
        <label className="kp-tut-field" htmlFor={`${searchId}-c`}>
          <span>Categoria</span>
          <select id={`${searchId}-c`} className="kp-tut-input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="todas">Todas as categorias</option>
            {TUTORIAL_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        </label>
        <label className="kp-tut-field" htmlFor={`${searchId}-l`}>
          <span>Nível</span>
          <select id={`${searchId}-l`} className="kp-tut-input" value={level} onChange={(e) => setLevel(e.target.value as LevelFilter)}>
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
        <PortalState
          variant="empty"
          title="Nenhum tutorial encontrado"
          action={<button type="button" className="kp-tut-clear ix-press" onClick={clear}>Limpar filtros</button>}
        >
          Nenhum tutorial corresponde ao filtro. Ajuste a busca, a categoria ou o nível.
        </PortalState>
      ) : (
        TUTORIAL_CATEGORIES.map((c) => {
          if (category !== 'todas' && category !== c.id) return null;
          const items = visible.filter((t) => t.category === c.id);
          const hasAny = TUTORIALS.some((t) => t.category === c.id);
          if (filtering && items.length === 0 && hasAny) return null;
          if (filtering && !hasAny && category === 'todas') return null;
          const [lead, ...rest] = items;
          return (
            <section key={c.id} className="kp-tut-category" aria-labelledby={`${searchId}-${c.id}`}>
              <h2 id={`${searchId}-${c.id}`} className="kp-tut-section-title">{c.title}</h2>
              {hasAny ? (
                <ul className="kp-tut-list">
                  {lead ? <LeadCard t={lead} done={done.includes(lead.slug)} /> : null}
                  {rest.map((t) => (
                    <RowCard key={t.slug} t={t} done={done.includes(t.slug)} />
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

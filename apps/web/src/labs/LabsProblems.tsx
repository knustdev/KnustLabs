import { PROBLEMS, PROBLEMS_SECTION } from '../content/labs';
import { LabsIcon } from './LabsIcons';

export function LabsProblems() {
  const s = PROBLEMS_SECTION;
  return (
    <section id={s.id} tabIndex={-1} className="lb-section" aria-labelledby="desafios-titulo">
      <div className="lb-section-inner">
        <p className="lb-eyebrow">{s.eyebrow}</p>
        <h2 id="desafios-titulo" className="lb-h2">{s.title}</h2>
        <ul className="lb-problems" data-reveal-group>
          {PROBLEMS.map((p) => (
            <li key={p.slug} className="lb-problem" data-reveal>
              <LabsIcon name={p.slug} />
              <h3>{p.problem}</h3>
              <p>{p.solution}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

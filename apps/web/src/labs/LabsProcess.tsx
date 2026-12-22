import { PROCESS, PROCESS_SECTION } from '../content/labs';

export function LabsProcess() {
  const s = PROCESS_SECTION;
  return (
    <section id={s.id} tabIndex={-1} className="lb-section" aria-labelledby="processo-titulo">
      <div className="lb-section-inner">
        <p className="lb-eyebrow">{s.eyebrow}</p>
        <h2 id="processo-titulo" className="lb-h2">{s.title}</h2>
        <ol className="lb-timeline">
          {PROCESS.map((p) => (
            <li key={p.order} className="lb-tl-item" data-reveal>
              <span className="lb-tl-num" aria-hidden="true">{String(p.order).padStart(2, '0')}</span>
              <h3 className="lb-tl-title">{p.title}</h3>
              <p className="lb-tl-text">{p.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

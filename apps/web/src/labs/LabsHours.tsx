import { useId, useState } from 'react';
import { AppLink } from '../components/AppLink';
import { Field } from '../components/Field';
import { HOURS_SECTION as s } from '../content/labsHome';
import { yearlyHours } from './story/yearlyHours';

export function HoursResult({ raw }: { raw: string }) {
  if (!raw.trim()) return <p className="lb-hours-hint">{s.empty}</p>;
  const total = yearlyHours(raw);
  if (total === null) return <p className="lb-hours-hint">{s.invalid}</p>;
  return (
    <>
      <p className="lb-hours-total">
        <span className="lb-hours-number">{total.toLocaleString('pt-BR')}</span> {s.unit}
      </p>
      <p className="lb-hours-hint">{s.math}</p>
    </>
  );
}

/** How many hours a year the visitor's repeated task takes. Nothing is stored or sent. */
export function LabsHours() {
  const [raw, setRaw] = useState('');
  const inputId = useId();
  return (
    <section id={s.id} tabIndex={-1} className="lb-section lb-hours" aria-labelledby="horas-titulo">
      <div className="lb-section-inner lb-hours-grid">
        <div className="lb-hours-ask" data-reveal>
          <h2 id="horas-titulo" className="lb-h2">{s.title}</h2>
          <Field
            id={inputId}
            label={s.label}
            hint={s.hint}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
          />
        </div>
        <div className="lb-hours-answer" data-reveal>
          <output htmlFor={inputId} aria-live="polite">
            <HoursResult raw={raw} />
          </output>
          <div className="lb-actions">
            <AppLink to={s.cta.to} className="lb-btn lb-btn-primary lb-btn-big">{s.cta.label}</AppLink>
          </div>
        </div>
      </div>
    </section>
  );
}

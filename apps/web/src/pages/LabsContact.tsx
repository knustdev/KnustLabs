import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { AppLink } from '../components/AppLink';
import { ShaderBackdrop } from '../components/ShaderBackdrop';
import '../labs/zod-csp';
import { LEAD_SERVICES } from '@knust/validation/leads';
import { Field } from '../components/Field';
import { CONTACT_PAGE as t, DETAIL_FIELDS, findService } from '../content/labs';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { createKeyTracker, errorsFor, initialValues, isService, submitLead, validateLead, type LeadErrors, type LeadFormValues } from '../labs/lead-form';
import '../labs/labs-contact.css';
import '../labs/labs-close.css';

const fieldId = (name: string) => `lead-${name}`;
const optional = (label: string) => `${label} ${t.optional}`;

/** Label, control and error for the controls `Field` does not cover (select, textarea). */
function Control({ name, label, error, children }: { name: string; label: ReactNode; error?: string; children: (props: object) => ReactNode }) {
  const id = fieldId(name);
  return (
    <div className="ui-field">
      <label htmlFor={id} className="ui-field-label">{label}</label>
      {children({ id, name, className: 'ui-input', 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : undefined })}
      {error && <p id={`${id}-error`} className="ui-field-error">{error}</p>}
    </div>
  );
}

export function LabsContact() {
  useDocumentTitle(t.title);
  const { search } = useLocation();
  const [values, setValues] = useState<LeadFormValues>(() => initialValues(search));
  const [errors, setErrors] = useState<LeadErrors>({});
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);
  const [sentId, setSentId] = useState('');
  /** Element to focus after the next render; a new object each time so repeats still move focus. */
  const [focus, setFocus] = useState<{ id: string }>();
  const inFlight = useRef(false);
  const [keyFor] = useState(() => createKeyTracker());

  useEffect(() => {
    if (focus) document.getElementById(focus.id)?.focus();
  }, [focus]);

  const clear = (name: string) => setErrors((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== name)));
  const set = <K extends keyof LeadFormValues>(name: K, value: LeadFormValues[K]) => {
    setValues((v) => ({ ...v, [name]: value }));
    clear(name);
  };
  const setDetail = (name: string, value: string) => {
    setValues((v) => ({ ...v, details: { ...v.details, [name]: value } }));
    clear(`details.${name}`);
  };

  const showErrors = (next: LeadErrors) => {
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) setFocus({ id: fieldId(first) });
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;
    setFailure('');
    const checked = validateLead(values);
    if (!checked.ok) return showErrors(checked.errors);
    setErrors({});
    inFlight.current = true;
    setSending(true);
    const result = await submitLead({ ...checked.payload, idempotencyKey: keyFor(checked.payload) });
    inFlight.current = false;
    setSending(false);
    if (result.kind === 'ok') {
      setSentId(result.id);
      setFocus({ id: 'lead-done' });
      return;
    }
    setFailure(t.errors[result.kind]);
    if (result.kind === 'validation' && result.fields.length > 0) showErrors(errorsFor(result.fields));
    else setFocus({ id: 'lead-failure' });
  }

  const input = (name: 'name' | 'email' | 'company' | 'segment' | 'systems' | 'deadline' | 'budget', extra: { type?: string; autoComplete?: string; required?: boolean } = {}) => (
    <Field
      id={fieldId(name)}
      name={name}
      label={extra.required ? t.labels[name] : optional(t.labels[name])}
      error={errors[name]}
      value={values[name]}
      onChange={(e) => set(name, e.target.value)}
      {...extra}
    />
  );
  const textarea = (name: 'problem' | 'extra', label: string, rows: number, required = false) => (
    <Control name={name} label={label} error={errors[name]}>
      {(props) => <textarea {...props} rows={rows} required={required} value={values[name]} onChange={(e) => set(name, e.target.value)} />}
    </Control>
  );

  if (sentId) {
    return (
      <section className="lb-page-hero lb-contact-page">
        <ShaderBackdrop />
        <div className="lb-section-inner lb-contact">
          <h1 id="lead-done" tabIndex={-1} className="lb-page-title">{t.done.heading}</h1>
          <p className="lb-lede">{t.done.protocol}: <strong className="lb-contact-id">{sentId}</strong></p>
          <p className="lb-lede">{t.done.note}</p>
          <div className="lb-actions">
            <AppLink to="/" className="lb-btn lb-btn-ghost">{t.done.back}</AppLink>
          </div>
        </div>
      </section>
    );
  }

  const details = values.service ? DETAIL_FIELDS[values.service] : [];
  return (
    <section className="lb-page-hero lb-contact-page">
      <ShaderBackdrop />
      <div className="lb-section-inner lb-contact lb-contact-split">
        <div className="lb-contact-intro">
          <p className="lb-eyebrow" data-enter>{t.eyebrow}</p>
          <h1 className="lb-page-title" data-enter="2">{t.heading}</h1>
          <p className="lb-lede" data-enter="3">{t.lede}</p>
        </div>
        <form className="lb-contact-form" noValidate onSubmit={onSubmit}>
          {failure && <p id="lead-failure" role="alert" tabIndex={-1} className="lb-contact-failure">{failure}</p>}
          <fieldset className="lb-contact-fields" disabled={sending}>
            <div className="lb-contact-grid">
              {input('name', { autoComplete: 'name', required: true })}
              {input('email', { type: 'email', autoComplete: 'email', required: true })}
            </div>
            <Control name="service" label={t.labels.service} error={errors.service}>
              {(props) => (
                <select {...props} required value={values.service} onChange={(e) => set('service', isService(e.target.value) ? e.target.value : '')}>
                  <option value="">{t.select}</option>
                  {LEAD_SERVICES.map((slug) => (
                    <option key={slug} value={slug}>{findService(slug)?.title ?? t.otherService}</option>
                  ))}
                </select>
              )}
            </Control>
            {textarea('problem', t.labels.problem, 6, true)}
            {details.length > 0 && (
              <fieldset className="lb-contact-details">
                <legend>{t.detailsLegend}</legend>
                {details.map((f) => (
                  <Control key={f.name} name={`details.${f.name}`} label={optional(f.label)} error={errors[`details.${f.name}`]}>
                    {(props) =>
                      f.options ? (
                        <select {...props} value={values.details[f.name] ?? ''} onChange={(e) => setDetail(f.name, e.target.value)}>
                          <option value="">{t.select}</option>
                          {f.options.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                      ) : (
                        <input {...props} value={values.details[f.name] ?? ''} onChange={(e) => setDetail(f.name, e.target.value)} />
                      )
                    }
                  </Control>
                ))}
              </fieldset>
            )}
            <div className="lb-contact-grid">
              {input('company', { autoComplete: 'organization' })}
              {input('segment')}
              {input('systems')}
              {input('deadline')}
              {input('budget')}
            </div>
            {textarea('extra', optional(t.labels.extra), 4)}
            <div className="lb-hp" aria-hidden="true">
              <label htmlFor="lead-website">Website</label>
              <input id="lead-website" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => set('website', e.target.value)} />
            </div>
            <div className="lb-contact-consent">
              <input
                type="checkbox"
                id="lead-consent"
                name="consent"
                required
                checked={values.consent}
                aria-invalid={errors.consent ? true : undefined}
                aria-describedby={errors.consent ? 'lead-consent-error' : undefined}
                onChange={(e) => set('consent', e.target.checked)}
              />
              <label htmlFor="lead-consent">{t.consent}</label>
            </div>
            <p>
              <AppLink className="ui-link" to="/privacidade" target="_blank" rel="noopener">{t.privacyLink}</AppLink>
            </p>
            {errors.consent && <p id="lead-consent-error" className="ui-field-error">{errors.consent}</p>}
          </fieldset>
          <button type="submit" className="lb-btn lb-btn-primary lb-contact-submit" aria-disabled={sending || undefined}>
            {sending ? t.sending : t.submit}
          </button>
        </form>
      </div>
    </section>
  );
}

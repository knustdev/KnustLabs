import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';

export interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: ReactNode;
  id?: string;
  hint?: ReactNode;
  /** Error message. Sets aria-invalid and is announced as an alert. */
  error?: ReactNode;
}

/** Labelled input. Focus shows a wine ruler under the field. */
export function Field({ label, id, hint, error, className, required, ...rest }: FieldProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="ui-field">
      <label htmlFor={inputId} className="ui-field-label">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="ui-field-hint">
          {hint}
        </p>
      )}
      <input
        {...rest}
        id={inputId}
        required={required}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={['ui-input', className].filter(Boolean).join(' ')}
      />
      {error && (
        <p id={errorId} role="alert" className="ui-field-error">
          {error}
        </p>
      )}
    </div>
  );
}

import { useId } from 'react';
import type { HTMLAttributes } from 'react';
import { Ruler } from './Ruler';

export interface SectionProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Section number shown as §NN. */
  index: number;
  /** Short label shown after the index, upper-cased. */
  label: string;
}

/** Section with the '§NN / LABEL' mono index and a ruler. The index names the region. */
export function Section({ index, label, children, className, ...rest }: SectionProps) {
  const id = useId();
  return (
    <section {...rest} aria-labelledby={id} className={['ui-section', className].filter(Boolean).join(' ')}>
      <div className="ui-section-head">
        <p id={id} className="ui-section-index">
          {`§${String(index).padStart(2, '0')} / ${label.toLocaleUpperCase('pt-BR')}`}
        </p>
        <Ruler />
      </div>
      {children}
    </section>
  );
}

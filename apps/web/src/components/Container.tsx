import type { ElementType, HTMLAttributes } from 'react';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Span = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export function Container({ as: Tag = 'div', className, ...rest }: HTMLAttributes<HTMLElement> & { as?: ElementType }) {
  return <Tag {...rest} className={cx('ui-container', className)} />;
}

/** 12-column grid. Children span the full row unless wrapped in Col. */
export function Grid({ as: Tag = 'div', className, ...rest }: HTMLAttributes<HTMLElement> & { as?: ElementType }) {
  return <Tag {...rest} className={cx('ui-grid', className)} />;
}

export interface ColProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  /** Columns from 0px. Default: full row. */
  span?: Span;
  /** Columns from 768px. */
  md?: Span;
  /** Columns from 1024px. */
  lg?: Span;
}

export function Col({ as: Tag = 'div', span, md, lg, className, ...rest }: ColProps) {
  return (
    <Tag
      {...rest}
      className={cx(span && `ui-col-${span}`, md && `ui-md-${md}`, lg && `ui-lg-${lg}`, className)}
    />
  );
}

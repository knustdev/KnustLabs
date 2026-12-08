import type { HTMLAttributes } from 'react';

export type BadgeTone = 'neutral' | 'signal' | 'success' | 'warning' | 'danger';

/** Status chip. State is always carried by the text, never by color alone. */
export function Badge({ tone = 'neutral', className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  const cls = ['ui-badge', tone !== 'neutral' && `ui-badge--${tone}`, className].filter(Boolean).join(' ');
  return <span {...rest} className={cls} />;
}

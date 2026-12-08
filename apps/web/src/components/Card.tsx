import type { ElementType, HTMLAttributes } from 'react';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  /** panel: off-white surface, 4px radius. Default: white, 8px radius. */
  variant?: 'card' | 'panel';
  flush?: boolean;
}

export function Card({ as: Tag = 'div', variant = 'card', flush = false, className, ...rest }: CardProps) {
  const cls = ['ui-card', variant === 'panel' && 'ui-card--panel', flush && 'ui-card--flush', className].filter(Boolean).join(' ');
  return <Tag {...rest} className={cls} />;
}

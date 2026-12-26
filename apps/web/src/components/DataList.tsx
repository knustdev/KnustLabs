import type { ReactNode } from 'react';

export interface DataListItem {
  label: ReactNode;
  value: ReactNode;
  /** Key value: shown in wine. */
  highlight?: boolean;
}

/** Label/value pairs as a semantic description list. */
export function DataList({ items, className }: { items: readonly DataListItem[]; className?: string }) {
  return (
    <dl className={['ui-dl', className].filter(Boolean).join(' ')}>
      {items.map((item, i) => (
        <div key={i} className="ui-dl-row">
          <dt>{item.label}</dt>
          <dd data-key={item.highlight || undefined}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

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

export interface TableColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: 'start' | 'end';
}

export interface TableProps<T> {
  /** Accessible name of the table. */
  caption: string;
  columns: readonly TableColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
}

/** Data table. Below 640px each row becomes a list; cells carry data-label for that layout. */
export function Table<T>({ caption, columns, rows, rowKey }: TableProps<T>) {
  return (
    <div className="ui-table-wrap">
      <table className="ui-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" data-align={c.align === 'end' ? 'end' : undefined}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((c) => (
                <td key={c.key} data-label={c.header} data-align={c.align === 'end' ? 'end' : undefined}>
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import type { ReactNode } from 'react';

export interface TableColumn<T> {
  key: string;
  /** Plain text: it becomes the mobile label of each cell. */
  header: string;
  render: (row: T) => ReactNode;
  align?: 'start' | 'end';
}

export interface TableProps<T> {
  caption: ReactNode;
  columns: readonly TableColumn<T>[];
  rows: readonly T[];
  getRowKey: (row: T, index: number) => string;
}

/** Data table. Headers carry scope="col"; below 640px the CSS turns each row into a labelled list. */
export function Table<T>({ caption, columns, rows, getRowKey }: TableProps<T>) {
  return (
    <div className="ui-table-wrap">
      <table className="ui-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" data-align={c.align}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={getRowKey(row, i)}>
              {columns.map((c) => (
                <td key={c.key} data-label={c.header} data-align={c.align}>
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import { useMemo, useState, type ReactNode } from 'react';

export type Column<T> = {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  /** Present = the column sorts by this value. */
  sortValue?: (row: T) => string | number | null;
  align?: 'left' | 'right';
};

type Props<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
  initialSort?: { key: string; descending?: boolean };
  empty?: ReactNode;
};

/** Header stuck at the top, sortable columns, clickable rows (also with Enter). */
export function Table<T>({ columns, rows, rowKey, onRowClick, initialSort, empty }: Props<T>) {
  const [sort, setSort] = useState(initialSort ?? null);

  const sorted = useMemo(() => {
    const column = columns.find((c) => c.key === sort?.key);
    if (!column?.sortValue) return rows;
    const value = column.sortValue;
    const direction = sort?.descending ? -1 : 1;
    // Empty values last, whichever the direction
    return [...rows].sort((a, b) => {
      const x = value(a);
      const y = value(b);
      if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
      return (x < y ? -1 : x > y ? 1 : 0) * direction;
    });
  }, [rows, columns, sort]);

  if (!rows.length && empty) return <>{empty}</>;

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key;
              return (
                <th key={c.key} className={c.align === 'right' ? 'text-right' : ''}
                  aria-sort={active ? (sort?.descending ? 'descending' : 'ascending') : undefined}>
                  {c.sortValue ? (
                    <button type="button" onClick={() => setSort({ key: c.key, descending: active ? !sort?.descending : false })}>
                      {c.label}{active ? (sort?.descending ? ' ↓' : ' ↑') : ''}
                    </button>
                  ) : c.label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={rowKey(row)}
              className={onRowClick ? 'clickable' : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={onRowClick ? (e) => { if (e.key === 'Enter') onRowClick(row); } : undefined}>
              {columns.map((c) => <td key={c.key} className={c.align === 'right' ? 'text-right tabular-nums' : ''}>{c.render(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

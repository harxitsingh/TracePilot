import React from 'react';
import { MethodBadge, StatusBadge } from './StatusBadge';

export { MethodBadge, StatusBadge };

/**
 * Theme-aware, keyboard-accessible DataTable component.
 * Pass `columns` ({ key, label, align, render }) and `rows`.
 */
export default function DataTable({
  columns,
  rows,
  rowKey = 'id',
  onRowClick,
  emptyMessage = 'No records match your filters.',
  getRowClassName,
  caption,
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-border bg-surface-inset">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-text-subtle ${
                  col.align === 'right' ? 'text-right' : 'text-left'
                }`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/80">
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-10 text-center text-sm text-text-subtle"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => {
              const clickable = typeof onRowClick === 'function';
              return (
                <tr
                  key={row[rowKey] || index}
                  onClick={clickable ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    clickable
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  tabIndex={clickable ? 0 : undefined}
                  className={`transition-colors hover:bg-surface-hover/80 ${
                    clickable ? 'cursor-pointer focus:bg-surface-hover focus:outline-none' : ''
                  } ${getRowClassName ? getRowClassName(row) : ''}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-[13px] text-text tabular-nums-metric ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

import React from 'react';

/**
 * Shared badge helpers for HTTP methods and status codes so every table stays consistent.
 */
export function MethodBadge({ method }) {
  const styles = {
    GET: 'bg-[#22D3EE]/10 text-[#22D3EE] border-[#22D3EE]/25',
    POST: 'bg-[#8B5CF6]/12 text-[#A78BFA] border-[#8B5CF6]/25',
    PUT: 'bg-[#F59E0B]/10 text-[#FBBF24] border-[#F59E0B]/25',
    PATCH: 'bg-[#F59E0B]/10 text-[#FBBF24] border-[#F59E0B]/25',
    DELETE: 'bg-[#EF4444]/10 text-[#F87171] border-[#EF4444]/25',
  };

  return (
    <span
      className={`mono-text inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${
        styles[method] || 'border-[#27272A] bg-[#1B1B1F] text-[#A1A1AA]'
      }`}
    >
      {method}
    </span>
  );
}

export function StatusBadge({ code }) {
  let cls = 'border-[#22C55E]/25 bg-[#22C55E]/10 text-[#22C55E]';
  if (code >= 500) {
    cls = 'border-[#EF4444]/25 bg-[#EF4444]/10 text-[#EF4444]';
  } else if (code >= 400) {
    cls = 'border-[#F59E0B]/25 bg-[#F59E0B]/10 text-[#FBBF24]';
  } else if (code >= 300) {
    cls = 'border-[#22D3EE]/25 bg-[#22D3EE]/10 text-[#22D3EE]';
  }

  return (
    <span
      className={`mono-text inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${cls}`}
    >
      {code}
    </span>
  );
}

/**
 * Simple reusable DataTable component.
 * Pass `columns` (array of { key, label, align, render }) and `rows`.
 */
export default function DataTable({
  columns,
  rows,
  rowKey = 'id',
  onRowClick,
  emptyMessage = 'No records match your filters.',
  getRowClassName,
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[#27272A] bg-[#0F0F12]">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[#71717A] ${
                  col.align === 'right' ? 'text-right' : 'text-left'
                }`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#27272A]/80">
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-10 text-center text-sm text-[#71717A]"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr
                key={row[rowKey] || index}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`transition-colors hover:bg-[#1B1B1F]/70 ${
                  onRowClick ? 'cursor-pointer' : ''
                } ${getRowClassName ? getRowClassName(row) : ''}`}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 text-[13px] text-[#FAFAFA] ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

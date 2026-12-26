/**
 * Escapes a single CSV cell safely, neutralizing formula-injection prefixes
 * (=, +, -, @, tab, CR) before RFC 4180 quoting.
 */
function sanitizeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Triggers a client-side CSV download from already-loaded table rows.
 * No fake network call or external library required.
 */
export function downloadCsv(filename, columns, rows) {
  if (!Array.isArray(columns) || !Array.isArray(rows) || rows.length === 0) return false;

  const headerLine = columns.map((c) => sanitizeCsvCell(c.header)).join(',');
  const dataLines = rows.map((row) =>
    columns.map((c) => sanitizeCsvCell(typeof c.value === 'function' ? c.value(row) : row[c.key])).join(',')
  );

  const csvContent = [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

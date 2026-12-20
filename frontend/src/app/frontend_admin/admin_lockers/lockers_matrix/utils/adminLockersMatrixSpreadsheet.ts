// RESPONSIBILITY: CSV and Excel (.xls) export helpers with HTML escaping and formula-injection neutralization.

import type { AdminLockersLockerMatrixViewModel } from '@/app/frontend_admin/admin_lockers/lockers_matrix/types/AdminLockersMatrixTypes';
import { toast } from '@/lib/toast';

const FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]/;

function escapeLockerCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const safeText = !isFiniteNumber && FORMULA_PREFIX_RE.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function escapeLockerExcelCell(value: unknown): string {
  const raw = String(value ?? '');
  const formulaSafe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return formulaSafe
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getLocalIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const HEADERS = [
  'Locker Number', 'Branch', 'Status', 'Assigned Student', 'Smart ID',
  'Phone', 'Shift Plan', 'Expiry Date', 'Allotted By', 'Allotted Date',
] as const;

export function exportLockersMatrixCsv(
  visibleLockers: readonly AdminLockersLockerMatrixViewModel[],
  activeBranchFilter: string,
) {
  const rows = visibleLockers.map((l) => [
    l.id, l.branchName || '—', l.status, l.student || '—', l.smartId || '—',
    l.phone || '—', l.shift || '—', l.expiry || '—', l.allottedByManager || '—', l.allottedDate || '—',
  ].map(escapeLockerCsvCell));
  const csvContent = '\uFEFF' + [HEADERS.map(escapeLockerCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `lockers-allotment-report-${activeBranchFilter.replaceAll(' ', '_')}-${getLocalIsoDate()}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast.success(`Exported ${visibleLockers.length} locker records to CSV`, { id: 'admin-lockers-export-csv' });
}

export function exportLockersMatrixExcel(
  visibleLockers: readonly AdminLockersLockerMatrixViewModel[],
  activeBranchFilter: string,
) {
  const rows = visibleLockers.map((l) => [
    `#${l.id}`, l.branchName || '—', l.status, l.student || '—', l.smartId || '—',
    l.phone || '—', l.shift || '—', l.expiry || '—', l.allottedByManager || '—', l.allottedDate || '—',
  ]);
  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      <style>
        table { border-collapse: collapse; width: 100%; font-family: sans-serif; font-size: 12px; }
        th { background-color: #312e81; color: #ffffff; font-weight: bold; padding: 10px; border: 1px solid #4338ca; text-align: left; }
        td { padding: 8px; border: 1px solid #cbd5e1; } tr:nth-child(even) { background-color: #eef2ff; }
      </style>
    </head>
    <body><table>
      <thead><tr>${HEADERS.map((h) => `<th>${escapeLockerExcelCell(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeLockerExcelCell(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></body></html>
  `.trim();
  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `lockers-allotment-report-${activeBranchFilter.replaceAll(' ', '_')}-${getLocalIsoDate()}.xls`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast.success(`Exported ${visibleLockers.length} locker records to Excel (.xls)`, { id: 'admin-lockers-export-excel' });
}

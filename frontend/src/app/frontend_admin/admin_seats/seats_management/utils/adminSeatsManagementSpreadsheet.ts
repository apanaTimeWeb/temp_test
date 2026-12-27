// RESPONSIBILITY: CSV and Excel (.xls) export helpers with HTML escaping and formula-injection neutralization.

import type { Seat } from '@/app/frontend_admin/admin_seats/seats_management/types/AdminSeatsManagementComponentTypes';
import { toLocalCalendarIsoDate } from '@/app/frontend_admin/admin_seats/seats_management/utils/AdminSeatsManagementFilterUtils';
import { toast } from '@/lib/toast';

const FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@|]/;

function escapeSeatCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const safeText = !isFiniteNumber && FORMULA_PREFIX_RE.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function escapeSeatExcelCell(value: unknown): string {
  const raw = String(value ?? '');
  const formulaSafe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return formulaSafe
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export interface SeatSpreadsheetLabels {
  headers?: readonly string[];
  csvSuccess?: (count: number) => string;
  excelSuccess?: (count: number) => string;
}

const DEFAULT_HEADERS = ['Seat Number', 'Branch', 'Zone / Floor', 'Status', 'Assigned Student', 'Last Maintenance', 'Maintenance Note'] as const;

function buildSeatRows(filtered: readonly Seat[]) {
  return filtered.map((s) => [
    s.seatNo,
    s.branch,
    s.zoneLabel?.trim() || '—',
    s.status,
    s.assignedTo || '—',
    s.lastMaintenance || '—',
    s.maintenanceNote?.trim() || '—',
  ]);
}

export function exportMasterSeatsCsv(filtered: readonly Seat[], labels?: SeatSpreadsheetLabels) {
  const headers = labels?.headers ?? DEFAULT_HEADERS;
  const rows = buildSeatRows(filtered).map((r) => r.map(escapeSeatCsvCell));
  const csvContent = '\uFEFF' + [headers.map(escapeSeatCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `seats-master-inventory-${toLocalCalendarIsoDate()}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast.success(labels?.csvSuccess ? labels.csvSuccess(filtered.length) : `Exported ${filtered.length} seats to CSV`, { id: 'admin-seats-management-export-csv' });
}

export function exportMasterSeatsExcel(filtered: readonly Seat[], labels?: SeatSpreadsheetLabels) {
  const headers = labels?.headers ?? DEFAULT_HEADERS;
  const rows = buildSeatRows(filtered);
  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      <style>
        table { border-collapse: collapse; width: 100%; font-family: sans-serif; font-size: 12px; }
        th { background-color: #0e7490; color: #ffffff; font-weight: bold; padding: 10px; border: 1px solid #155e75; text-align: left; }
        td { padding: 8px; border: 1px solid #cbd5e1; } tr:nth-child(even) { background-color: #ecfeff; }
      </style>
    </head>
    <body><table>
      <thead><tr>${headers.map((h) => `<th>${escapeSeatExcelCell(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeSeatExcelCell(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></body></html>
  `.trim();
  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `seats-master-inventory-${toLocalCalendarIsoDate()}.xls`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast.success(labels?.excelSuccess ? labels.excelSuccess(filtered.length) : `Exported ${filtered.length} seats to Excel (.xls)`, { id: 'admin-seats-management-export-excel' });
}

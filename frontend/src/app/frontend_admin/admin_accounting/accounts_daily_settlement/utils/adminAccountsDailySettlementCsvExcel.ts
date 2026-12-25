import type { DailySettlementRecord } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import {
  formatMinorUnitsPlain,
  normalizeSettlementCurrency,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
import { toast } from '@/lib/toast';

export function escapeSettlementHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function toLocalCalendarIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function triggerSettlementDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const SETTLEMENT_HEADERS = [
  'Date', 'Shift', 'Branch', 'Manager', 'Currency', 'Opening Cash', 'Cash Collected',
  'UPI Collected', 'Expenses Paid', 'Expected Closing',
  'Actual Handover', 'Variance', 'Status', 'Approved By',
];

export function escapeSettlementExcelCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const isPlainSignedDecimal = /^-?\d+(?:\.\d+)?$/.test(text.trim());
  const safeText = !isFiniteNumber && !isPlainSignedDecimal && /^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text;
  return escapeSettlementHtml(safeText);
}

function escapeSettlementCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const isPlainSignedDecimal = /^-?\d+(?:\.\d+)?$/.test(text.trim());
  const safeText = !isFiniteNumber && !isPlainSignedDecimal && /^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

function mapSettlementExportRow(r: DailySettlementRecord, formatStatus: (s: string) => string, fallbackApprover: string) {
  const currency = normalizeSettlementCurrency(r.currency);
  return [
    r.date,
    r.shiftName,
    r.branchName,
    r.managerName,
    currency,
    formatMinorUnitsPlain(r.openingCash, currency),
    formatMinorUnitsPlain(r.cashCollected, currency),
    formatMinorUnitsPlain(r.upiCollected, currency),
    formatMinorUnitsPlain(r.expensesPaid, currency),
    formatMinorUnitsPlain(r.expectedClosingCash, currency),
    formatMinorUnitsPlain(r.actualHandoverCash, currency),
    formatMinorUnitsPlain(r.difference, currency),
    formatStatus(r.status),
    r.approvedBy ?? fallbackApprover,
  ];
}

export interface SettlementExportLabels {
  csvSuccess?: (count: number) => string;
  excelSuccess?: (count: number) => string;
  pendingAudit?: string;
}

export function exportDailySettlementsCsv(records: DailySettlementRecord[], labels?: SettlementExportLabels): void {
  const rows = records.map((r) => mapSettlementExportRow(r, (s) => s, '').map(escapeSettlementCsvCell));
  const csv = '\uFEFF' + [SETTLEMENT_HEADERS.map(escapeSettlementCsvCell).join(','), ...rows.map((row) => row.join(','))].join('\n');
  triggerSettlementDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    `admin-daily-settlement-history-${toLocalCalendarIsoDate()}.csv`,
  );
  toast.success(labels?.csvSuccess ? labels.csvSuccess(records.length) : `Exported ${records.length} settlement records to CSV`, { id: 'daily-settlement-csv-export' });
}

export function exportDailySettlementsExcel(records: DailySettlementRecord[], labels?: SettlementExportLabels): void {
  const rows = records.map((r) => mapSettlementExportRow(r, (s) => s.replace(/_/g, ' '), labels?.pendingAudit ?? 'Pending Audit'));
  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      <style>
        table { border-collapse: collapse; width: 100%; font-family: sans-serif; font-size: 12px; }
        th { background-color: #047857; color: #ffffff; font-weight: bold; padding: 10px; border: 1px solid #065f46; text-align: left; }
        td { padding: 8px; border: 1px solid #cbd5e1; } tr:nth-child(even) { background-color: #ecfdf5; }
      </style>
    </head>
    <body><table>
      <thead><tr>${SETTLEMENT_HEADERS.map((h) => `<th>${escapeSettlementExcelCell(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeSettlementExcelCell(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></body></html>
  `.trim();
  triggerSettlementDownload(
    new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' }),
    `admin-daily-settlement-history-${toLocalCalendarIsoDate()}.xls`,
  );
  toast.success(labels?.excelSuccess ? labels.excelSuccess(records.length) : `Exported ${records.length} settlement records to Excel (.xls)`, { id: 'daily-settlement-excel-export' });
}

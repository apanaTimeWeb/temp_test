import type { AdminAccountingSeatGapRow } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/types/AdminAccountsSeatGapReportTypes';
import { formatAdminAccountingCurrency } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportFormatCurrency';

const FORMULA_PREFIX = /^[\u0000-\u0020]*[=+\-@\t\r]/;
const PLAIN_SIGNED_NUMBER = /^-?\d+(?:\.\d+)?$/;

export function escapeAdminAccountingCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const isPlainDecimal = PLAIN_SIGNED_NUMBER.test(text.trim());
  const safeText = !isFiniteNumber && !isPlainDecimal && FORMULA_PREFIX.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

/** Exports the visible seat-gap rows in the same formatted currency units shown by the table. */
export function buildAdminAccountsSeatGapReportCsv(
  rows: readonly AdminAccountingSeatGapRow[],
  options?: { locale?: string; currency?: string },
): string {
  const currency = options?.currency?.trim().toUpperCase() || rows[0]?.currency || 'INR';
  const locale = options?.locale ?? 'en-IN';
  const data: readonly (readonly unknown[])[] = [
    ['Seat No', 'Shift', 'Floor', 'Last Occupied', 'Gap Days', `Revenue Loss (${currency})`, 'Status'],
    ...rows.map((row) => [
      row.seatNo,
      row.shift,
      row.floor,
      row.lastOccupied,
      row.gapDays,
      formatAdminAccountingCurrency(row.revenueLoss, locale, row.currency ?? currency),
      row.status,
    ]),
  ];
  return `\uFEFF${data.map((row) => row.map(escapeAdminAccountingCsvCell).join(',')).join('\r\n')}`;
}

/** Starts a CSV download while preserving the URL until the browser has consumed the Blob. */
export function downloadAdminAccountingCsv(filename: string, csv: string): void {
  if (typeof window === 'undefined') return;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.hidden = true;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

import type { AdminAccountingSeatGapRow } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/types/AdminAccountsSeatGapReportTypes';
import {
  adminAccountingMinorToMajor,
  formatAdminAccountingCurrency,
  resolveSafeCurrencyCode,
} from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/AdminAccountsSeatGapReportFormatCurrency';

const FORMULA_PREFIX = /^[\u0000-\u0020]*[=+\-@\t\r]/;
const PLAIN_SIGNED_NUMBER = /^-?\d+(?:\.\d+)?$/;

export function escapeAdminAccountingCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const isPlainDecimal = PLAIN_SIGNED_NUMBER.test(text.trim());
  const safeText = !isFiniteNumber && !isPlainDecimal && FORMULA_PREFIX.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

/** Exports seat-gap rows as genuine UTF-8 BOM CSV with Branch, Currency, formatted display, and formula-ready numeric loss. */
export function buildAdminAccountsSeatGapReportCsv(
  rows: readonly AdminAccountingSeatGapRow[],
  options?: { locale?: string; currency?: string; formatShift?: (s: string) => string; formatStatus?: (s: string) => string },
): string {
  const fallbackCurrency = resolveSafeCurrencyCode(options?.currency ?? rows[0]?.currency);
  const distinctCurrencies = new Set(rows.map((r) => resolveSafeCurrencyCode(r.currency ?? fallbackCurrency)));
  const isMixed = distinctCurrencies.size > 1;
  const headerCurrency = isMixed ? 'Per Currency' : (Array.from(distinctCurrencies)[0] ?? fallbackCurrency);
  const locale = options?.locale ?? 'en-IN';
  const data: readonly (readonly unknown[])[] = [
    ['Seat No', 'Branch', 'Shift', 'Floor', 'Last Occupied', 'Gap Days', 'Currency', `Revenue Loss (${headerCurrency})`, `Revenue Loss Numeric (${headerCurrency})`, 'Status'],
    ...rows.map((row) => {
      const rowCurrency = resolveSafeCurrencyCode(row.currency ?? fallbackCurrency);
      const formattedShift = options?.formatShift ? options.formatShift(row.shift) : row.shift;
      const formattedStatus = options?.formatStatus ? options.formatStatus(row.status) : row.status;
      return [
        row.seatNo,
        row.branch ?? '—',
        formattedShift,
        row.floor,
        row.lastOccupied,
        row.gapDays,
        rowCurrency,
        formatAdminAccountingCurrency(row.revenueLoss, locale, rowCurrency),
        adminAccountingMinorToMajor(row.revenueLoss, rowCurrency, locale),
        formattedStatus,
      ];
    }),
  ];
  return `\uFEFF${data.map((row) => row.map(escapeAdminAccountingCsvCell).join(',')).join('\r\n')}`;
}

/** Starts a UTF-8 BOM CSV download while preserving the URL until the browser has consumed the Blob. */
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

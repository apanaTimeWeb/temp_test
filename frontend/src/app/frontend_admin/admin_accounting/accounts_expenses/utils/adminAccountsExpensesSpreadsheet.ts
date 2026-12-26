import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import { escapeExpenseHtml } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/adminAccountsExpensesFilter';
import {
  adminAccountingMinorToMajor,
  getExpenseCurrencyFractionDigits,
  resolveSafeExpenseCurrency,
} from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/AdminAccountsExpensesFormatCurrency';
import { toast } from '@/lib/toast';

function toLocalCalendarIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function triggerExpenseDownload(blob: Blob, filename: string): void {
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

const FORMULA_PREFIX = /^[\u0000-\u0020]*[=+\-@\t\r]/;
const PLAIN_SIGNED_NUMBER = /^-?\d+(?:\.\d+)?$/;

export function escapeExpenseExcelCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const safeText = !isFiniteNumber && FORMULA_PREFIX.test(text) ? `'${text}` : text;
  return escapeExpenseHtml(safeText);
}

function escapeExpenseCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const isPlainDecimal = PLAIN_SIGNED_NUMBER.test(text.trim());
  const safeText = !isFiniteNumber && !isPlainDecimal && FORMULA_PREFIX.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

function buildExpenseSpreadsheetCsv(visibleExpenses: AdminAccountingExpense[], includeApprovedDate: boolean): string {
  const headers = includeApprovedDate
    ? ['ID', 'Date', 'Description', 'Category', 'Currency', 'Amount', 'Payment Method', 'Paid By', 'Branch', 'Status', 'Approved By', 'Approved Date', 'Voucher / Receipt Ref']
    : ['ID', 'Date', 'Description', 'Category', 'Currency', 'Amount', 'Payment Method', 'Paid By', 'Branch', 'Status', 'Approved By', 'Voucher / Receipt Ref'];
  const rows = visibleExpenses.map((e) => {
    const currency = resolveSafeExpenseCurrency(e.currency);
    const digits = getExpenseCurrencyFractionDigits(currency);
    const majorAmount = adminAccountingMinorToMajor(e.amount ?? 0, currency).toFixed(digits);
    const approver = e.approvedBy?.trim() || '—';
    const base = [
      e.id,
      e.date ?? '',
      e.description ?? '',
      e.category ?? '',
      currency,
      majorAmount,
      e.mode ?? 'cash',
      e.paidBy ?? '',
      e.branchName ?? '',
      e.status ?? 'APPROVED',
      approver,
    ];
    if (includeApprovedDate) base.push(e.approvedAt ? e.approvedAt.slice(0, 10) : '');
    base.push(e.voucherNo ?? `EXP-${e.id}`);
    return base.map(escapeExpenseCsvCell);
  });
  return `\uFEFF${[headers.map(escapeExpenseCsvCell).join(','), ...rows.map((row) => row.join(','))].join('\r\n')}`;
}

export function exportAdminExpensesCsv(visibleExpenses: AdminAccountingExpense[]): void {
  const csv = buildExpenseSpreadsheetCsv(visibleExpenses, true);
  triggerExpenseDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    `admin-accounting-expenses-${toLocalCalendarIsoDate()}.csv`,
  );
  toast.success(`Exported ${visibleExpenses.length} expense records to CSV`, { id: 'admin-expenses-csv-export' });
}

export function exportAdminExpensesExcel(visibleExpenses: AdminAccountingExpense[], successMessage?: string): void {
  const csv = buildExpenseSpreadsheetCsv(visibleExpenses, false);
  // Genuine UTF-8 BOM CSV avoids Excel HTML-as-.xls format/security warnings without unapproved dependencies.
  triggerExpenseDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    `admin-accounting-expenses-${toLocalCalendarIsoDate()}-excel.csv`,
  );
  toast.success(
    successMessage || `Exported ${visibleExpenses.length} expense records as Excel-compatible CSV`,
    { id: 'admin-expenses-excel-export' },
  );
}

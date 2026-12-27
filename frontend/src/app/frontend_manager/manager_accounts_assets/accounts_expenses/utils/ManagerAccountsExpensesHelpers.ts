// RESPONSIBILITY: Pure date-window, CSV export, and currency display helpers for accounts_expenses.
import type { ManagerExpensesTimeHorizon } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';

const INR_FIXED_TWO = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });
const MS_PER_DAY = 86_400_000;

export function formatExpensesInrRupees(rupees: number, currency = 'INR', locale = 'en-IN'): string {
  if (!Number.isFinite(rupees)) return '—';
  return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(rupees);
}

export function buildInitialDemoExpenses(mockRows: Expense[]): Expense[] {
  const today = new Date();
  const offsets = [0, 1, 3, 7, 14, 25];
  return mockRows.map((exp, idx) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (offsets[idx] ?? 25));
    return { ...exp, date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d) };
  });
}

function parseLocalCalendarDate(dateStr: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (m) {
    const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const parsed = Date.parse(dateStr);
  return Number.isNaN(parsed) ? null : new Date(parsed);
}

export function isExpenseInTimeHorizon(
  dateStr: string,
  timeHorizon: ManagerExpensesTimeHorizon,
  customStartDate: string,
  customEndDate: string,
): boolean {
  if (timeHorizon === 'all') return true;
  const d = parseLocalCalendarDate(dateStr);
  if (!d) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (timeHorizon === 'today') return d.getTime() >= startOfToday && d.getTime() < startOfToday + MS_PER_DAY;
  if (timeHorizon === 'this_week') {
    const startOfWeek = startOfToday - ((now.getDay() || 7) - 1) * MS_PER_DAY;
    return d.getTime() >= startOfWeek && d.getTime() <= startOfWeek + 7 * MS_PER_DAY;
  }
  if (timeHorizon === 'this_month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  if (timeHorizon === 'custom') {
    if (customStartDate && d.getTime() < new Date(`${customStartDate}T00:00:00`).getTime()) return false;
    if (customEndDate) {
      const endStart = new Date(`${customEndDate}T00:00:00`).getTime();
      if (d.getTime() >= endStart + MS_PER_DAY) return false;
    }
  }
  return true;
}

export function getExpensesTimeHorizonLabel(
  timeHorizon: ManagerExpensesTimeHorizon,
  customStartDate: string,
  customEndDate: string,
): string {
  switch (timeHorizon) {
    case 'all': return 'All Time';
    case 'today': return 'Today';
    case 'this_week': return 'This Week';
    case 'this_month': return 'This Month';
    case 'custom': return customStartDate && customEndDate ? `${customStartDate} to ${customEndDate}` : 'Custom Range';
    default: return 'This Month';
  }
}

/** Escapes CSV cells against quotes and spreadsheet formula injection (leading quote stays inside). */
export function escapeExpensesCsvCell(v: unknown): string {
  const s = String(v ?? '');
  const escaped = s.replace(/"/g, '""');
  return /^[\u0000-\u0020]*[=+\-@]/.test(s) ? `"'${escaped}"` : `"${escaped}"`;
}

function triggerCsvDownload(csvText: string, filename: string): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+/, '') || 'expenses_ledger.csv';
  const content = csvText.startsWith('\uFEFF') ? csvText : `\uFEFF${csvText}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: safeName.endsWith('.csv') ? safeName : `${safeName}.csv`,
    hidden: true,
  });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadServerExpensesCsv(filename: string, csv: string): void {
  triggerCsvDownload(csv, filename);
}

export function exportExpensesToCsv(expenses: Expense[], timeHorizonLabel: string): void {
  const header = ['Date', 'Description', 'Voucher #', 'Category', 'Amount (INR)', 'Payment Mode', 'Fund Source', 'Paid By', 'Status']
    .map(escapeExpensesCsvCell).join(',');
  const rows = expenses
    .map((e) => [
      e.date,
      e.description,
      e.voucherNo ?? '',
      e.category,
      INR_FIXED_TWO.format(e.amount / 100),
      e.mode,
      e.source ?? (e.mode === 'cash' ? 'petty_cash' : 'bank_direct'),
      e.paidBy,
      e.status ?? 'PENDING_APPROVAL',
    ].map(escapeExpensesCsvCell).join(','))
    .join('\r\n');
  const slug = timeHorizonLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerCsvDownload(`${header}\r\n${rows}`, `expenses_ledger_${slug}_${new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())}.csv`);
}

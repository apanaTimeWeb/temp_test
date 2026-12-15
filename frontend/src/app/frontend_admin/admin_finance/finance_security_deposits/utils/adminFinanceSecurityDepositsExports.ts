import type {
  AdminDepositsTimeHorizon,
  AdminFinanceSecurityDeposit,
  DepositSortField,
  SecurityDepositStatus,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { toast } from 'sonner';

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? '');
  const safe = /^[\u0000-\u0020]*[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function toLocalIsoCalendarDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDepositCalendarDay(rawDate: string | undefined): string | null {
  if (!rawDate) return null;
  const trimmed = rawDate.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return toLocalIsoCalendarDate(parsed);
}

export function computeSecurityDepositTimeWindowBounds(
  timeHorizon: AdminDepositsTimeHorizon,
  customStartDate: string,
  customEndDate: string,
): { dateFrom?: string; dateTo?: string } {
  const now = new Date();
  if (timeHorizon === 'today') {
    const today = toLocalIsoCalendarDate(now);
    return { dateFrom: today, dateTo: today };
  }
  if (timeHorizon === 'this_week') {
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    return { dateFrom: toLocalIsoCalendarDate(weekStart), dateTo: toLocalIsoCalendarDate(now) };
  }
  if (timeHorizon === 'this_month') {
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    return { dateFrom: toLocalIsoCalendarDate(monthStart), dateTo: toLocalIsoCalendarDate(now) };
  }
  if (timeHorizon === 'custom') {
    return {
      dateFrom: customStartDate.trim() || undefined,
      dateTo: customEndDate.trim() || undefined,
    };
  }
  return {};
}

export function filterDepositsByTimeHorizon(
  deposits: AdminFinanceSecurityDeposit[],
  timeHorizon: AdminDepositsTimeHorizon,
  customStartDate: string,
  customEndDate: string
): AdminFinanceSecurityDeposit[] {
  if (timeHorizon === 'all') return deposits;
  const { dateFrom, dateTo } = computeSecurityDepositTimeWindowBounds(timeHorizon, customStartDate, customEndDate);
  return deposits.filter((d) => {
    const day = parseDepositCalendarDay(d.collectedDate);
    if (!day) return false;
    if (dateFrom && day < dateFrom) return false;
    if (dateTo && day > dateTo) return false;
    return true;
  });
}

export function filterAndSortSecurityDeposits(
  timeFilteredDeposits: AdminFinanceSecurityDeposit[],
  opts: {
    isAllBranches: boolean;
    selectedBranch: { name: string } | null;
    statusFilter: 'all' | SecurityDepositStatus;
    searchQuery: string;
    sortField: DepositSortField | null;
    sortDirection: 'asc' | 'desc';
  }
): { filtered: AdminFinanceSecurityDeposit[]; sortedRows: AdminFinanceSecurityDeposit[] } {
  const { isAllBranches, selectedBranch, statusFilter, searchQuery, sortField, sortDirection } = opts;
  const q = searchQuery.trim().toLowerCase();
  const filtered = timeFilteredDeposits.filter((d) => {
    const matchBranch = isAllBranches || !selectedBranch || !d.branch || d.branch.toLowerCase().includes(selectedBranch.name.toLowerCase());
    const matchStatus = statusFilter === 'all' || d.status === statusFilter;
    const matchSearch =
      !q ||
      d.studentName.toLowerCase().includes(q) ||
      d.smartId.toLowerCase().includes(q) ||
      (d.seat && d.seat.toLowerCase().includes(q)) ||
      (d.phone && d.phone.includes(q)) ||
      (d.branch && d.branch.toLowerCase().includes(q));
    return matchBranch && matchStatus && matchSearch;
  });
  if (!sortField) return { filtered, sortedRows: filtered };
  const sortedRows = [...filtered].sort((a, b) => {
    const aVal = a[sortField];
    const bVal = b[sortField];
    const cmp =
      typeof aVal === 'number' && typeof bVal === 'number'
        ? aVal - bVal
        : String(aVal ?? '').localeCompare(String(bVal ?? ''), undefined, { numeric: true, sensitivity: 'base' });
    return sortDirection === 'asc' ? cmp : -cmp;
  });
  return { filtered, sortedRows };
}

export function getTimeHorizonLabel(timeHorizon: AdminDepositsTimeHorizon, customStartDate: string, customEndDate: string): string {
  switch (timeHorizon) {
    case 'today': return 'Today';
    case 'this_week': return 'This Week';
    case 'this_month': return 'This Month';
    case 'custom': return customStartDate && customEndDate ? `${customStartDate} - ${customEndDate}` : 'Custom Range';
    default: return 'All Time';
  }
}

export function exportSecurityDepositsCsv(rows: AdminFinanceSecurityDeposit[]): void {
  const headers = ['Student Name', 'Smart ID', 'Seat', 'Branch', 'Currency', 'Deposit Amount', 'Status', 'Collected By', 'Collected Date', 'Deduction Amount', 'Deduction Reason', 'Refunded Date', 'Phone']
    .map(escapeCsvCell)
    .join(',');
  const body = rows
    .map((d) => [d.studentName, d.smartId, d.seat || 'N/A', d.branch || '', d.currency || 'INR', d.depositAmount, d.status, d.collectedBy, d.collectedDate, d.deductionAmount || 0, d.deductionReason || '', d.refundedDate || '', d.phone || ''].map(escapeCsvCell).join(','))
    .join('\r\n');
  const blob = new Blob([`\uFEFF${headers}\r\n${body}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), {
    href: url,
    download: `security_deposits_ledger_${new Date().toISOString().slice(0, 10)}.csv`,
    hidden: true,
  });
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast.success('Security deposits ledger exported to CSV successfully', { id: 'security-deposits-csv-export' });
}

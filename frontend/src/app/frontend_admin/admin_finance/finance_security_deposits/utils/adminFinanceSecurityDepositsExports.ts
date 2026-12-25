// RESPONSIBILITY: Filtering, sorting, and CSV export helpers for security deposits (date helpers re-exported).

import type {
  AdminFinanceSecurityDeposit,
  DepositSortField,
  SecurityDepositStatus,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import {
  computeSecurityDepositTimeWindowBounds,
  filterDepositsByTimeHorizon,
  getTimeHorizonLabel,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/adminFinanceSecurityDepositsDateUtils';
import { toast } from '@/lib/toast';

function formatLocalSecurityDepositsExportDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export {
  computeSecurityDepositTimeWindowBounds,
  filterDepositsByTimeHorizon,
  getTimeHorizonLabel,
};

export function escapeSecurityDepositCsvCell(value: unknown): string {
  const s = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const safe = !isFiniteNumber && /^[\u0000-\u0020]*[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function maskDepositPhone(raw?: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\s+/g, '');
  if (digits.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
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
  },
): { filtered: AdminFinanceSecurityDeposit[]; sortedRows: AdminFinanceSecurityDeposit[] } {
  const { isAllBranches, selectedBranch, statusFilter, searchQuery, sortField, sortDirection } = opts;
  const q = searchQuery.trim().toLowerCase();
  const selectedName = (selectedBranch?.name ?? '').toLowerCase().trim();
  const filtered = timeFilteredDeposits.filter((d) => {
    const matchBranch = isAllBranches || !selectedBranch || (Boolean(selectedName) && (d.branch ?? '').trim().toLowerCase() === selectedName);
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

export function exportSecurityDepositsCsv(rows: AdminFinanceSecurityDeposit[], successMessage?: string): void {
  const headers = ['Student Name', 'Smart ID', 'Seat', 'Branch', 'Currency', 'Deposit Amount', 'Status', 'Collected By', 'Collected Date', 'Deduction Amount', 'Deduction Reason', 'Refunded Date', 'Phone']
    .map(escapeSecurityDepositCsvCell)
    .join(',');
  const body = rows
    .map((d) => [d.studentName, d.smartId, d.seat || 'N/A', d.branch || '', d.currency || 'INR', d.depositAmount, d.status, d.collectedBy, d.collectedDate, d.deductionAmount || 0, d.deductionReason || '', d.refundedDate || '', maskDepositPhone(d.phone)].map(escapeSecurityDepositCsvCell).join(','))
    .join('\r\n');
  const blob = new Blob([`\uFEFF${headers}\r\n${body}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), {
    href: url,
    download: `security_deposits_ledger_${formatLocalSecurityDepositsExportDate()}.csv`,
    hidden: true,
  });
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast.success(successMessage ?? 'Security deposits ledger exported to CSV successfully', { id: 'security-deposits-csv-export' });
}

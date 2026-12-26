import type {
  AdminFinanceAutoSuspendSuspendedStudent,
  SuspendSortField,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';

export function formatLocalAutoSuspendExportDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function escapeAutoSuspendCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const isFiniteNumber = typeof value === 'number' && Number.isFinite(value);
  const safeText = !isFiniteNumber && /^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

function maskAutoSuspendPhone(raw?: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\s+/g, '');
  if (digits.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export function filterAndSortSuspendedStudents(
  suspended: AdminFinanceAutoSuspendSuspendedStudent[],
  opts: {
    searchQuery: string;
    shiftFilter: string;
    overdueFilter: string;
    isAllBranches: boolean;
    selectedBranch: { id?: string; name: string } | null;
    sortField: SuspendSortField | null;
    sortDirection: 'asc' | 'desc';
  }
): { filtered: AdminFinanceAutoSuspendSuspendedStudent[]; sortedRows: AdminFinanceAutoSuspendSuspendedStudent[] } {
  const { searchQuery, shiftFilter, overdueFilter, isAllBranches, selectedBranch, sortField, sortDirection } = opts;
  const q = searchQuery.trim().toLowerCase();
  const minDays = overdueFilter === 'all' ? 0 : Number(overdueFilter);
  const filtered = suspended.filter((s) => {
    const matchBranch =
      isAllBranches ||
      !selectedBranch ||
      (s.branchId && selectedBranch.id
        ? s.branchId.toLowerCase() === selectedBranch.id.toLowerCase()
        : Boolean(s.branch) && s.branch!.trim().toLowerCase() === selectedBranch.name.trim().toLowerCase());
    const rShift = s.shift.trim().toLowerCase();
    const fShift = shiftFilter.trim().toLowerCase();
    const matchShift = shiftFilter === 'all' || rShift === fShift || rShift.startsWith(`${fShift} `);
    const matchOverdue = s.daysOverdue >= minDays;
    const matchSearch =
      !q ||
      s.studentName.toLowerCase().includes(q) ||
      s.smartId.toLowerCase().includes(q) ||
      s.seat.toLowerCase().includes(q) ||
      s.shift.toLowerCase().includes(q) ||
      (s.phone && s.phone.includes(q)) ||
      (s.branch && s.branch.toLowerCase().includes(q));
    return matchBranch && matchShift && matchOverdue && matchSearch;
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

export function exportAutoSuspendCsv(rows: AdminFinanceAutoSuspendSuspendedStudent[]): void {
  const headers = ['Student Name', 'Smart ID', 'Seat', 'Shift', 'Branch', 'Pending Dues', 'Currency', 'Plan', 'Days Overdue', 'Suspended Since', 'Phone']
    .map(escapeAutoSuspendCsvCell)
    .join(',');
  const body = rows
    .map((s) => [s.studentName, s.smartId, s.seat, s.shift, s.branch || '', Number(s.duesAmount ?? 0), s.currency || 'INR', s.planName || '', s.daysOverdue, s.suspendedSince, maskAutoSuspendPhone(s.phone)].map(escapeAutoSuspendCsvCell).join(','))
    .join('\r\n');
  const blob = new Blob([`\uFEFF${headers}\r\n${body}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = Object.assign(document.createElement('a'), {
    href: url,
    download: `auto_suspend_defaulters_${formatLocalAutoSuspendExportDate()}.csv`,
    hidden: true,
  });
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

import type {
  AdminFinanceAutoSuspendConfig,
  AdminFinanceAutoSuspendSuspendedStudent,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';

export const ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG: AdminFinanceAutoSuspendConfig = {
  daysBeforeSuspend: 7,
  currentlySuspended: 0,
  autoRestoredThisMonth: 0,
  manualRestores: 0,
};

const VALID_SHIFTS = new Set(['Morning', 'Afternoon', 'Evening', 'Night', 'Full Day']);

export function hasFailureEnvelope(res: unknown): string | null {
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    const msg = (res as { message?: unknown }).message;
    return typeof msg === 'string' && msg ? msg : 'Request failed';
  }
  return null;
}

export function mapSuspendedMemberRow(
  r: Record<string, unknown>,
  idx: number,
  selectedBranchName: string | undefined,
  uuidMap: Record<number, string>
): AdminFinanceAutoSuspendSuspendedStudent {
  const numericId = typeof r.id === 'number' ? r.id : idx + 1;
  if (r.id !== undefined) uuidMap[numericId] = String(r.id);
  const shiftStr = String(r.shiftName ?? r.shift ?? 'Morning');
  return {
    id: numericId,
    studentId: numericId,
    studentName: String(r.fullName ?? r.name ?? 'Member'),
    smartId: String(r.smartId ?? r.memberCode ?? r.id ?? '—'),
    phone: String(r.phone ?? ''),
    seat: r.seatNumber ? String(r.seatNumber) : '—',
    shift: VALID_SHIFTS.has(shiftStr) ? (shiftStr as AdminFinanceAutoSuspendSuspendedStudent['shift']) : 'Morning',
    branch: String(r.branchName ?? selectedBranchName ?? 'Main Branch'),
    duesAmount: Number(r.duesAmount ?? r.dueAmount ?? 0),
    daysOverdue: Number(r.daysOverdue ?? r.overdueDays ?? 0),
    suspendedSince: String(r.updatedAt ?? r.createdAt ?? '').slice(0, 10) || '—',
    planName: String(r.planName ?? 'Standard'),
  };
}

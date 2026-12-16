import type {
  AdminFinanceAutoSuspendConfig,
  AdminFinanceAutoSuspendSuspendedStudent,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import { displayValue } from '@/lib/display_value';

export const ADMIN_FINANCE_DEFAULT_AUTO_SUSPEND_CONFIG: AdminFinanceAutoSuspendConfig = {
  daysBeforeSuspend: 7,
  currentlySuspended: 0,
  autoRestoredThisMonth: 0,
  manualRestores: 0,
};

const VALID_SHIFTS = new Set(['Morning', 'Afternoon', 'Evening', 'Night', 'Full Day']);

export function mapSuspendedMemberRow(
  r: Record<string, unknown>,
  idx: number,
  selectedBranchName: string | undefined,
  uuidMap: Record<number, string>,
): AdminFinanceAutoSuspendSuspendedStudent {
  const numericId = typeof r.id === 'number' ? r.id : idx + 1;
  if (r.id !== undefined) uuidMap[numericId] = String(r.id);
  const shiftStr = String(r.shiftName ?? r.shift ?? 'Morning');
  return {
    id: numericId,
    studentId: numericId,
    studentName: displayValue(typeof r.fullName === 'string' ? r.fullName : typeof r.name === 'string' ? r.name : null),
    smartId: displayValue(
      typeof r.smartId === 'string'
        ? r.smartId
        : typeof r.memberCode === 'string'
          ? r.memberCode
          : r.id !== undefined
            ? String(r.id)
            : null,
    ),
    phone: typeof r.phone === 'string' ? r.phone : '',
    seat: r.seatNumber ? String(r.seatNumber) : '—',
    shift: VALID_SHIFTS.has(shiftStr) ? (shiftStr as AdminFinanceAutoSuspendSuspendedStudent['shift']) : 'Morning',
    branchId: typeof r.branchId === 'string' && r.branchId.trim() ? r.branchId : undefined,
    branch: displayValue(typeof r.branchName === 'string' ? r.branchName : selectedBranchName ?? null),
    duesAmount: Number(r.duesAmount ?? r.dueAmount ?? 0),
    currency: typeof r.currency === 'string' && r.currency.trim() ? r.currency.trim().toUpperCase() : undefined,
    daysOverdue: Number(r.daysOverdue ?? r.overdueDays ?? 0),
    suspendedSince: String(r.updatedAt ?? r.createdAt ?? '').slice(0, 10) || '—',
    planName: displayValue(typeof r.planName === 'string' ? r.planName : null),
  };
}

// RESPONSIBILITY: Pure SQL-to-domain mappers for auto-suspend rules and suspended member rows (Rule 89).
// FLOW: repositories -> admin-finance-auto-suspend.mapper.ts -> domain output

import { ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_CURRENCY } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-constants/admin-finance-auto-suspend.constants.js';
import type { AdminFinanceAutoSuspendRuleDomain } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-domain/admin-finance-auto-suspend.domain.js';
import type {
  AutoSuspendRuleSqlRow,
  SuspendedMemberItem,
  SuspendedMemberSqlRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-types/admin-finance-auto-suspend.types.js';

export function mapAutoSuspendRuleRow(r: AutoSuspendRuleSqlRow): AdminFinanceAutoSuspendRuleDomain {
  return {
    id: r.id,
    libraryId: r.library_id,
    branchId: r.branch_id,
    enabled: Boolean(r.enabled),
    overdueGraceDays: Number(r.overdue_grace_days ?? 0),
    maxConsecutiveAbsentDays: Number(r.max_consecutive_absent_days ?? 0),
    releaseSeatOnSuspend: Boolean(r.release_seat_on_suspend),
    updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
  };
}

export function mapSuspendedMemberRow(r: SuspendedMemberSqlRow): SuspendedMemberItem {
  const minor = Number(r.due_fee_minor ?? '0');
  return {
    id: r.id,
    name: r.name,
    memberCode: r.member_code,
    phone: r.phone,
    branchId: r.branch_id,
    branchName: r.branch_name,
    planName: r.plan_name,
    seatNumber: r.seat_number,
    shiftName: r.shift_name,
    duesAmount: Number.isFinite(minor) ? Math.round(minor / 100) : 0,
    currency: r.currency?.trim() || ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_CURRENCY,
    daysOverdue: Number(r.days_overdue ?? 0),
    status: r.status,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
  };
}

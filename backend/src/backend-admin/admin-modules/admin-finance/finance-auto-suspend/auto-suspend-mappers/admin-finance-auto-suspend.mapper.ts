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
    ...(r.send_whatsapp_warning !== undefined ? { sendWhatsappWarning: Boolean(r.send_whatsapp_warning) } : {}),
    updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
  };
}

function resolveCurrencyMinorDivisor(currencyCode: string): number {
  const code = /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_CURRENCY;
  try {
    const digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
    return 10 ** digits;
  } catch {
    return 100;
  }
}

export function mapSuspendedMemberRow(r: SuspendedMemberSqlRow): SuspendedMemberItem {
  const currency = r.currency?.trim().toUpperCase() || ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_CURRENCY;
  const minor = Number(r.due_fee_minor ?? '0');
  const divisor = resolveCurrencyMinorDivisor(currency);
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
    duesAmount: Number.isFinite(minor) ? minor / divisor : 0,
    currency,
    daysOverdue: Number(r.days_overdue ?? 0),
    status: r.status,
    ...(r.suspended_since !== undefined ? { suspendedSince: r.suspended_since instanceof Date ? r.suspended_since.toISOString() : r.suspended_since ? String(r.suspended_since) : null } : {}),
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
  };
}

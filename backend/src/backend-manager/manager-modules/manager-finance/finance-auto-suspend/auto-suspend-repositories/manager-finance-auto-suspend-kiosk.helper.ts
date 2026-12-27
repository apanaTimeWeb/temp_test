// RESPONSIBILITY: Parameterized read-only kiosk gate check query evaluating live member status, expiry, blacklist, and PENDING payment promise exemption.
// FLOW: ManagerFinanceAutoSuspendService -> manager-finance-auto-suspend-kiosk.helper.ts -> PostgreSQL

import {
  ManagerFinanceAutoSuspendForbiddenException,
  ManagerFinanceAutoSuspendNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-exceptions/manager-finance-auto-suspend.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceAutoSuspendKioskCheckResultDomain } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-domain/manager-finance-auto-suspend.domain.js';

interface KioskMemberRow {
  readonly id: string;
  readonly branch_id: string;
  readonly phone: string | null;
  readonly status: string;
  readonly expiry_date: string | null;
  readonly suspended_since: string | null;
  readonly consecutive_absent_days: number | string;
}

function diffCalendarDays(laterIso: string, earlierIso: string): number {
  const a = Date.parse(`${laterIso.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${earlierIso.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= b) return 0;
  return Math.round((a - b) / 86_400_000);
}

/**
 * Evaluates live PostgreSQL entrance gate access for a member inside tenant/branch scope.
 */
export async function checkAutoSuspendKioskAccess(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  businessDate: string,
  actorBranchId?: string,
): Promise<ManagerFinanceAutoSuspendKioskCheckResultDomain> {
  const memberRows = (await manager.query(
    `SELECT id::text AS id, branch_id::text AS branch_id, phone, status::text AS status,
            expiry_date::text AS expiry_date,
            COALESCE(suspended_since::date::text, status_changed_at::date::text) AS suspended_since,
            COALESCE(consecutive_absent_days, 0)::int AS consecutive_absent_days
       FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, memberId],
  )) as KioskMemberRow[];

  const member = memberRows[0];
  if (!member) {
    throw new ManagerFinanceAutoSuspendNotFoundException('Member not found');
  }
  if (actorBranchId && member.branch_id.toLowerCase() !== actorBranchId.toLowerCase()) {
    throw new ManagerFinanceAutoSuspendForbiddenException('Cross-branch kiosk check denied');
  }

  const digits = (member.phone ?? '').replace(/\D/g, '').slice(-10);
  const [blacklistRows, promiseRows] = await Promise.all([
    manager.query(
      `SELECT id::text AS id FROM public.admin_blacklist_entries bl
        WHERE bl.library_id = $1::uuid AND bl.status::text = 'BLACKLISTED' AND bl.deleted_at IS NULL
          AND (bl.ban_valid_until IS NULL OR bl.ban_valid_until >= $5::date)
          AND (bl.ban_scope::text = 'NETWORK_WIDE' OR bl.branch_id = $3::uuid)
          AND (bl.member_id = $2::uuid OR ($4::text <> '' AND LENGTH($4::text) >= 7 AND RIGHT(REGEXP_REPLACE(COALESCE(bl.phone, ''), '\\D', '', 'g'), 10) = $4::text))
        LIMIT 1`,
      [libraryId, memberId, member.branch_id, digits, businessDate],
    ) as Promise<Array<{ id: string }>>,
    manager.query(
      `SELECT id::text AS id FROM public.manager_payment_promises
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status::text = 'PENDING' AND expected_date >= $4::date
          AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, member.branch_id, memberId, businessDate],
    ) as Promise<Array<{ id: string }>>,
  ]);

  const status = String(member.status ?? '').toUpperCase();
  const isBlacklisted = blacklistRows.length > 0;
  const hasActivePaymentPromise = promiseRows.length > 0;
  const expiryDateOnly = member.expiry_date ? member.expiry_date.slice(0, 10) : null;
  const isExpiredByDate = Boolean(expiryDateOnly && expiryDateOnly < businessDate);
  const daysOverdue = isExpiredByDate && expiryDateOnly
    ? diffCalendarDays(businessDate, expiryDateOnly)
    : Math.max(0, Number(member.consecutive_absent_days ?? 0));
  const suspendedSince = status === 'SUSPENDED' ? member.suspended_since : null;

  if (isBlacklisted) {
    return { memberId, allowed: false, reason: 'BLACKLISTED', status, daysOverdue, hasActivePaymentPromise, suspendedSince, isBlacklisted: true };
  }
  if (status === 'BLOCKED') {
    return { memberId, allowed: false, reason: 'MEMBER_BLOCKED', status, daysOverdue, hasActivePaymentPromise, suspendedSince, isBlacklisted: false };
  }
  if (status === 'SUSPENDED') {
    return { memberId, allowed: false, reason: 'MEMBER_SUSPENDED', status, daysOverdue, hasActivePaymentPromise, suspendedSince, isBlacklisted: false };
  }
  if (status === 'EXPIRED' || isExpiredByDate) {
    return hasActivePaymentPromise
      ? { memberId, allowed: true, reason: 'PAYMENT_PROMISE_EXEMPTION', status, daysOverdue, hasActivePaymentPromise: true, suspendedSince, isBlacklisted: false }
      : { memberId, allowed: false, reason: 'MEMBERSHIP_EXPIRED', status, daysOverdue, hasActivePaymentPromise: false, suspendedSince, isBlacklisted: false };
  }
  if (status === 'ACTIVE') {
    return { memberId, allowed: true, reason: 'ACTIVE_ACCESS_GRANTED', status, daysOverdue, hasActivePaymentPromise, suspendedSince, isBlacklisted: false };
  }
  return { memberId, allowed: false, reason: 'INACTIVE_STATUS', status, daysOverdue, hasActivePaymentPromise, suspendedSince, isBlacklisted: false };
}

// RESPONSIBILITY: Pure mapper and date/LIKE helpers for admin_security_deposits (Rule 89).
// FLOW: repositories -> admin-finance-security-deposits.mapper.ts -> domain output

import { Injectable } from '@nestjs/common';

import { DEPOSIT_ISO_DATE_RE } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-constants/admin-finance-security-deposits.constants.js';

import type { AdminFinanceSecurityDepositDomain } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-domain/admin-finance-security-deposits.domain.js';
import type { DepositSqlRow } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-types/admin-finance-security-deposits.types.js';

export type AdminSecurityDepositDbRow = DepositSqlRow;

export function formatDepositDateOnly(val: Date | string | null | undefined): string | null {
  if (val === null || val === undefined) return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    const yyyy = String(val.getUTCFullYear()).padStart(4, '0');
    const mm = String(val.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(val.getUTCDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  const trimmed = String(val).trim();
  return trimmed ? trimmed.slice(0, 10) : null;
}

export function isValidDepositCalendarDate(raw: string): boolean {
  if (!DEPOSIT_ISO_DATE_RE.test(raw)) return false;
  const [yStr, mStr, dStr] = raw.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function escapeDepositLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

export function mapDepositRow(row: DepositSqlRow): AdminFinanceSecurityDepositDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    ...(row.branch_name ? { branchName: row.branch_name } : {}),
    memberId: row.member_id,
    ...(row.student_name ? { studentName: row.student_name } : {}),
    ...(row.smart_id ? { smartId: row.smart_id } : {}),
    ...(row.student_phone ? { studentPhone: row.student_phone } : {}),
    depositAmountMinor: String(row.deposit_amount_minor),
    deductionAmountMinor: String(row.deduction_amount_minor),
    currency: row.currency,
    ...(row.mode ? { mode: row.mode } : {}),
    deductionReason: row.deduction_reason,
    collectedBy: row.collected_by,
    collectedDate: formatDepositDateOnly(row.collected_date) ?? '',
    refundedDate: formatDepositDateOnly(row.refunded_date),
    seatCode: row.seat_code,
    status: row.status,
    ...(row.lost_key_fee_minor !== undefined ? { lostKeyFeeMinor: row.lost_key_fee_minor !== null ? String(row.lost_key_fee_minor) : null } : {}),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

export function resolveSettleDeduction(
  existingStatus: string,
  depositAmountMinor: string,
  existingDeductionMinor: string,
  requestedStatus: string,
  absoluteMinor: number | undefined,
  deltaMinor: number | undefined,
): { ok: true; status: string; deductionAmountMinor: number; deductionDeltaMinor: number | null; appendDeductionReason: boolean } | { ok: false; error: string } {
  if (absoluteMinor !== undefined && deltaMinor !== undefined) {
    return { ok: false, error: 'Provide either deductionDeltaMinor or deductionAmountMinor, not both' };
  }
  const depositBig = BigInt(depositAmountMinor);
  const existingBig = BigInt(existingDeductionMinor ?? 0);
  if (deltaMinor !== undefined) {
    const deltaBig = BigInt(deltaMinor);
    const nextBig = existingBig + deltaBig;
    if (nextBig > depositBig) return { ok: false, error: 'deductionDeltaMinor exceeds remaining deposit balance' };
    const status = requestedStatus === 'HELD' && nextBig >= depositBig ? 'FORFEITED' : requestedStatus;
    return { ok: true, status, deductionAmountMinor: Number(nextBig), deductionDeltaMinor: Number(deltaBig), appendDeductionReason: true };
  }
  const nextMinor = absoluteMinor !== undefined ? absoluteMinor : Number(existingBig);
  if (BigInt(nextMinor) > depositBig) return { ok: false, error: 'deductionAmountMinor must not exceed depositAmountMinor' };
  const appendReason = existingStatus === 'HELD' && requestedStatus === 'HELD' && BigInt(nextMinor) > existingBig;
  return { ok: true, status: requestedStatus, deductionAmountMinor: nextMinor, deductionDeltaMinor: null, appendDeductionReason: appendReason };
}

@Injectable()
export class AdminFinanceSecurityDepositsMapper {
  toDomain(row: DepositSqlRow): AdminFinanceSecurityDepositDomain {
    return mapDepositRow(row);
  }
}

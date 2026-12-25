// RESPONSIBILITY: Pure mapper and date/LIKE helpers for admin_refunds (Rule 89).
// FLOW: repositories -> admin-finance-refunds.mapper.ts -> domain output

import { Injectable } from '@nestjs/common';

import { REFUND_ISO_DATE_RE } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-constants/admin-finance-refunds.constants.js';

import type { AdminFinanceRefundDomain } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-domain/admin-finance-refunds.domain.js';
import type { RefundSqlRow } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-types/admin-finance-refunds.types.js';

export type AdminRefundDbRow = RefundSqlRow;

export function formatRefundDateOnly(val: Date | string | null | undefined): string | null {
  if (val === null || val === undefined) return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    const yyyy = String(val.getFullYear()).padStart(4, '0');
    const mm = String(val.getMonth() + 1).padStart(2, '0');
    const dd = String(val.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  const trimmed = String(val).trim();
  if (!trimmed) return null;
  return trimmed.slice(0, 10);
}

export function isValidRefundCalendarDate(raw: string): boolean {
  if (!REFUND_ISO_DATE_RE.test(raw)) return false;
  const [yStr, mStr, dStr] = raw.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function escapeRefundsLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

export function mapRefundRow(row: RefundSqlRow): AdminFinanceRefundDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    ...(row.branch_name !== undefined ? { branchName: row.branch_name } : {}),
    memberId: row.member_id,
    ...(row.student_name !== undefined ? { studentName: row.student_name } : {}),
    ...(row.smart_id !== undefined ? { smartId: row.smart_id } : {}),
    ...(row.student_phone !== undefined ? { studentPhone: row.student_phone } : {}),
    ...(row.student_email !== undefined ? { studentEmail: row.student_email } : {}),
    paymentId: row.payment_id,
    securityDepositId: row.security_deposit_id,
    exitDate: formatRefundDateOnly(row.exit_date),
    depositHeldMinor: String(row.deposit_held_minor),
    deductionAmountMinor: String(row.deduction_amount_minor),
    refundAmountMinor: String(row.refund_amount_minor),
    currency: row.currency,
    reason: row.reason,
    paymentMethod: row.payment_method,
    rejectionReason: row.rejection_reason,
    ...(row.transaction_utr !== undefined ? { transactionUtr: row.transaction_utr } : {}),
    ...(row.beneficiary_account !== undefined ? { beneficiaryAccount: row.beneficiary_account } : {}),
    ...(row.receipt_number !== undefined ? { receiptNumber: row.receipt_number } : {}),
    ...(row.notes !== undefined ? { notes: row.notes } : {}),
    processedDate: formatRefundDateOnly(row.processed_date),
    status: row.status,
    processedBy: row.processed_by,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

@Injectable()
export class AdminFinanceRefundsMapper {
  toDomain(row: RefundSqlRow): AdminFinanceRefundDomain {
    return mapRefundRow(row);
  }
}

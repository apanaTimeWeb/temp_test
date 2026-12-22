// RESPONSIBILITY: Pure mapper, LIKE wildcard escaper, and local-safe ISO date helpers for admin_payments (Rule 89).
// FLOW: repositories | service -> AdminFinancePaymentsMapper -> domain output

import { Injectable } from '@nestjs/common';

import { ADMIN_FINANCE_PAYMENTS_ISO_DATE_REGEX } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';

import type { AdminFinancePaymentDomain } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain.js';
import type { AdminPaymentDbRow } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types.js';

export type { AdminPaymentDbRow };

export function escapePaymentsLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, '\\$&');
}

export function isValidPaymentCalendarDate(value: string): boolean {
  if (!ADMIN_FINANCE_PAYMENTS_ISO_DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map((p) => Number.parseInt(p, 10));
  if (!y || !m || !d) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function formatPaymentDateOnly(val: Date | string): string {
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

@Injectable()
export class AdminFinancePaymentsMapper {
  toDomain(row: AdminPaymentDbRow): AdminFinancePaymentDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
      receiptNumber: row.receipt_number,
      memberId: row.member_id,
      ...(row.student_name !== undefined ? { studentName: row.student_name } : {}),
      ...(row.smart_id !== undefined ? { smartId: row.smart_id } : {}),
      ...(row.student_phone !== undefined ? { studentPhone: row.student_phone } : {}),
      ...(row.student_email !== undefined ? { studentEmail: row.student_email } : {}),
      ...(row.branch_name !== undefined ? { branchName: row.branch_name } : {}),
      couponId: row.coupon_id,
      paymentDate: formatPaymentDateOnly(row.payment_date),
      amountMinor: String(row.amount_minor),
      lateFeeMinor: String(row.late_fee_minor),
      currency: row.currency,
      mode: row.mode,
      txnId: row.txn_id,
      receivedBy: row.received_by,
      status: row.status,
      remark: row.remark,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}

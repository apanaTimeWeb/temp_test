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

export function getPaymentCurrencyFactor(currency = 'INR'): bigint {
  const code = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
  try {
    const digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
    return 10n ** BigInt(digits);
  } catch {
    return 100n;
  }
}

/**
 * Computes minor-unit coupon credit for a payment without divide-by-zero on 100% PERCENT coupons.
 * FLAT discount_value is stored in major currency units; PERCENT discount_value is integer 1..100.
 * Result is capped at remaining payable balance (dueFeeMinor - amountMinor when dueFeeMinor is tracked).
 */
export function computeCouponCreditMinor(
  discountType: 'FLAT' | 'PERCENT',
  discountValue: number,
  paidAmountMinor: number | bigint,
  currency = 'INR',
  currentDueFeeMinor?: bigint | null,
): bigint {
  const val = BigInt(Math.max(0, Math.trunc(discountValue)));
  const paid = typeof paidAmountMinor === 'bigint' ? (paidAmountMinor > 0n ? paidAmountMinor : 0n) : BigInt(Math.max(0, Math.trunc(paidAmountMinor)));
  if (val <= 0n) return 0n;
  let raw = 0n;
  if (discountType === 'FLAT') {
    raw = val * getPaymentCurrencyFactor(currency);
  } else {
    if (val >= 100n) return 0n;
    const denom = 100n - val;
    const gross = (paid * 100n + denom / 2n) / denom;
    raw = gross > paid ? gross - paid : 0n;
  }
  const cap = currentDueFeeMinor != null
    ? (currentDueFeeMinor > paid ? currentDueFeeMinor - paid : 0n)
    : paid;
  return raw > cap ? cap : raw;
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
      ...(row.plan_name !== undefined ? { planName: row.plan_name } : {}),
      ...(row.shift_name !== undefined ? { shiftName: row.shift_name } : {}),
      ...(row.period_start !== undefined ? { periodStart: row.period_start ? formatPaymentDateOnly(row.period_start) : null } : {}),
      ...(row.period_end !== undefined ? { periodEnd: row.period_end ? formatPaymentDateOnly(row.period_end) : null } : {}),
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}

// RESPONSIBILITY: Pure mapper for admin_payments (Rule 89).
// FLOW: AdminFinancePaymentsRepository -> AdminFinancePaymentsMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminFinancePaymentDomain } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain.js';

export interface AdminPaymentDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly receipt_number: string;
  readonly member_id: string;
  readonly student_name?: string | null;
  readonly smart_id?: string | null;
  readonly student_phone?: string | null;
  readonly student_email?: string | null;
  readonly branch_name?: string | null;
  readonly coupon_id: string | null;
  readonly payment_date: string;
  readonly amount_minor: string;
  readonly late_fee_minor: string;
  readonly currency: string;
  readonly mode: string;
  readonly txn_id: string | null;
  readonly received_by: string | null;
  readonly status: string;
  readonly remark: string | null;
  readonly created_at: Date | string;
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
      paymentDate: row.payment_date,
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

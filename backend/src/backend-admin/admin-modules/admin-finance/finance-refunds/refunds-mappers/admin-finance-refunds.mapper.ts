// RESPONSIBILITY: Pure mapper for admin_refunds (Rule 89).
// FLOW: AdminFinanceRefundsRepository -> AdminFinanceRefundsMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminFinanceRefundDomain } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-domain/admin-finance-refunds.domain.js';

export interface AdminRefundDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly member_id: string;
  readonly student_name?: string | null;
  readonly smart_id?: string | null;
  readonly student_phone?: string | null;
  readonly student_email?: string | null;
  readonly payment_id: string | null;
  readonly security_deposit_id: string | null;
  readonly exit_date: string | null;
  readonly deposit_held_minor: string;
  readonly deduction_amount_minor: string;
  readonly refund_amount_minor: string;
  readonly currency: string;
  readonly reason: string;
  readonly payment_method: string | null;
  readonly rejection_reason: string | null;
  readonly processed_date: string | null;
  readonly status: string;
  readonly processed_by: string | null;
  readonly created_at: Date | string;
}

@Injectable()
export class AdminFinanceRefundsMapper {
  toDomain(row: AdminRefundDbRow): AdminFinanceRefundDomain {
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
      exitDate: row.exit_date,
      depositHeldMinor: String(row.deposit_held_minor),
      deductionAmountMinor: String(row.deduction_amount_minor),
      refundAmountMinor: String(row.refund_amount_minor),
      currency: row.currency,
      reason: row.reason,
      paymentMethod: row.payment_method,
      rejectionReason: row.rejection_reason,
      processedDate: row.processed_date,
      status: row.status,
      processedBy: row.processed_by,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}

// RESPONSIBILITY: Pure mapper for admin_security_deposits (Rule 89).
// FLOW: AdminFinanceSecurityDepositsRepository -> AdminFinanceSecurityDepositsMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminFinanceSecurityDepositDomain } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-domain/admin-finance-security-deposits.domain.js';

export interface AdminSecurityDepositDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly member_id: string;
  readonly deposit_amount_minor: string;
  readonly deduction_amount_minor: string;
  readonly currency: string;
  readonly deduction_reason: string | null;
  readonly collected_by: string;
  readonly collected_date: string;
  readonly refunded_date: string | null;
  readonly seat_code: string | null;
  readonly status: string;
  readonly created_at: Date | string;
}

@Injectable()
export class AdminFinanceSecurityDepositsMapper {
  toDomain(row: AdminSecurityDepositDbRow): AdminFinanceSecurityDepositDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      branchId: row.branch_id,
      memberId: row.member_id,
      depositAmountMinor: String(row.deposit_amount_minor),
      deductionAmountMinor: String(row.deduction_amount_minor),
      currency: row.currency,
      deductionReason: row.deduction_reason,
      collectedBy: row.collected_by,
      collectedDate: row.collected_date,
      refundedDate: row.refunded_date,
      seatCode: row.seat_code,
      status: row.status,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}

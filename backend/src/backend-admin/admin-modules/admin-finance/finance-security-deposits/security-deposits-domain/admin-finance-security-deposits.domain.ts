// RESPONSIBILITY: Pure domain model for member security deposits (Rule 89).
// FLOW: AdminFinanceSecurityDepositsCommandController | AdminFinanceSecurityDepositsMapper | AdminFinanceSecurityDepositsQueryController | AdminFinanceSecurityDepositsRepository | +1 more -> admin-finance-security-deposits.domain.ts

export interface AdminFinanceSecurityDepositDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName?: string;
  readonly memberId: string;
  readonly studentName?: string;
  readonly smartId?: string;
  readonly studentPhone?: string;
  readonly depositAmountMinor: string;
  readonly deductionAmountMinor: string;
  readonly currency: string;
  readonly mode?: string | null;
  readonly deductionReason: string | null;
  readonly collectedBy: string;
  readonly collectedDate: string;
  readonly refundedDate: string | null;
  readonly seatCode: string | null;
  readonly status: string;
  readonly lostKeyFeeMinor?: string | null;
  readonly createdAt: string;
}

export interface AdminFinanceSecurityDepositMemberOptionDomain {
  readonly id: string;
  readonly branchId: string;
  readonly name: string;
  readonly memberCode: string | null;
  readonly status: string;
}

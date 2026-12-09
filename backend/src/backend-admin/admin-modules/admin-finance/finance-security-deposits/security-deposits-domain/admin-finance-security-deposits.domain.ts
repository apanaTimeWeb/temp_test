// RESPONSIBILITY: Pure domain model for member security deposits (Rule 89).
export interface AdminFinanceSecurityDepositDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly depositAmountMinor: string;
  readonly deductionAmountMinor: string;
  readonly currency: string;
  readonly deductionReason: string | null;
  readonly collectedBy: string;
  readonly collectedDate: string;
  readonly refundedDate: string | null;
  readonly seatCode: string | null;
  readonly status: string;
  readonly createdAt: string;
}

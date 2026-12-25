// RESPONSIBILITY: Pure domain model for member refunds (Rule 89).
// FLOW: AdminFinanceRefundsCommandController | AdminFinanceRefundsMapper | AdminFinanceRefundsQueryController | AdminFinanceRefundsRepository | +1 more -> admin-finance-refunds.domain.ts

export interface AdminFinanceRefundDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName?: string | null;
  readonly memberId: string;
  readonly studentName?: string | null;
  readonly smartId?: string | null;
  readonly studentPhone?: string | null;
  readonly studentEmail?: string | null;
  readonly paymentId: string | null;
  readonly securityDepositId: string | null;
  readonly exitDate: string | null;
  readonly depositHeldMinor: string;
  readonly deductionAmountMinor: string;
  readonly refundAmountMinor: string;
  readonly currency: string;
  readonly reason: string;
  readonly paymentMethod: string | null;
  readonly rejectionReason: string | null;
  readonly transactionUtr?: string | null;
  readonly beneficiaryAccount?: string | null;
  readonly receiptNumber?: string | null;
  readonly notes?: string | null;
  readonly processedDate: string | null;
  readonly status: string;
  readonly processedBy: string | null;
  readonly createdAt: string;
}

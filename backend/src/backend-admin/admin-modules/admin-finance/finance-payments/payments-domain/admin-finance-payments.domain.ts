// RESPONSIBILITY: Pure domain model for member fee payments (Rule 89).
// FLOW: AdminFinancePaymentsCommandController | AdminFinancePaymentsMapper | AdminFinancePaymentsQueryController | AdminFinancePaymentsRepository | +1 more -> admin-finance-payments.domain.ts

export interface AdminFinancePaymentDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly receiptNumber: string;
  readonly memberId: string;
  readonly studentName?: string | null;
  readonly smartId?: string | null;
  readonly studentPhone?: string | null;
  readonly studentEmail?: string | null;
  readonly branchName?: string | null;
  readonly couponId: string | null;
  readonly paymentDate: string;
  readonly amountMinor: string;
  readonly lateFeeMinor: string;
  readonly currency: string;
  readonly mode: string;
  readonly txnId: string | null;
  readonly receivedBy: string | null;
  readonly status: string;
  readonly remark: string | null;
  readonly planName?: string | null;
  readonly shiftName?: string | null;
  readonly periodStart?: string | null;
  readonly periodEnd?: string | null;
  readonly createdAt: string;
}

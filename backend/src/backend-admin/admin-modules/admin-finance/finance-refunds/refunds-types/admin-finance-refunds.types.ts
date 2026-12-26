// RESPONSIBILITY: Shared typed SQL row and repository input interfaces for finance refunds.
// FLOW: repositories | services | mappers -> admin-finance-refunds.types.ts

export interface AdminFinanceRefundActorContext {
  readonly actorId?: string | undefined;
  readonly actorRole?: string | undefined;
}

export interface RefundSqlRow {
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
  readonly exit_date: Date | string | null;
  readonly deposit_held_minor: string;
  readonly deduction_amount_minor: string;
  readonly refund_amount_minor: string;
  readonly currency: string;
  readonly reason: string;
  readonly payment_method: string | null;
  readonly rejection_reason: string | null;
  readonly transaction_utr?: string | null;
  readonly beneficiary_account?: string | null;
  readonly receipt_number?: string | null;
  readonly notes?: string | null;
  readonly processed_date: Date | string | null;
  readonly status: string;
  readonly processed_by: string | null;
  readonly created_at: Date | string;
}

export interface RefundListFilter {
  readonly libraryId: string;
  readonly branchId?: string | undefined;
  readonly status?: string | undefined;
  readonly page: number;
  readonly limit: number;
  readonly search?: string | undefined;
  readonly dateFrom?: string | undefined;
  readonly dateTo?: string | undefined;
}

export interface RefundCreateInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly paymentId: string | null;
  readonly securityDepositId: string | null;
  readonly exitDate: string | null;
  readonly depositHeldMinor: number;
  readonly deductionAmountMinor: number;
  readonly refundAmountMinor: number;
  readonly currency: string;
  readonly reason: string;
  readonly paymentMethod: string | null;
  readonly processedBy: string;
}

export interface RefundStatusUpdateInput {
  readonly status: string;
  readonly processedBy: string;
  readonly rejectionReason: string | null;
  readonly paymentMethod: string | null;
  readonly transactionUtr?: string | null;
  readonly beneficiaryAccount?: string | null;
  readonly receiptNumber?: string | null;
  readonly notes?: string | null;
}

export interface RefundAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string | null;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
}

export interface RefundOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

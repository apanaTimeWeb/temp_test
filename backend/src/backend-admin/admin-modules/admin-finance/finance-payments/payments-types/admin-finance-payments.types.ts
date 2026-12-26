// RESPONSIBILITY: Local SQL row, create input, actor, audit, outbox, and validation types for finance payments.
// FLOW: mappers | repositories | service | controllers -> admin-finance-payments.types.ts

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
  readonly payment_date: Date | string;
  readonly amount_minor: string;
  readonly late_fee_minor: string;
  readonly currency: string;
  readonly mode: string;
  readonly txn_id: string | null;
  readonly received_by: string | null;
  readonly status: string;
  readonly remark: string | null;
  readonly plan_name?: string | null;
  readonly shift_name?: string | null;
  readonly period_start?: Date | string | null;
  readonly period_end?: Date | string | null;
  readonly created_at: Date | string;
}

export interface AdminFinancePaymentCreateInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly couponId: string | null;
  readonly paymentDate: string;
  readonly amountMinor: number;
  readonly lateFeeMinor: number;
  readonly currency: string;
  readonly mode: string;
  readonly txnId: string | null;
  readonly receivedBy: string | null;
  readonly remark: string | null;
}

export interface AdminFinancePaymentActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface AdminFinancePaymentAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue?: Readonly<Record<string, unknown>> | null;
  readonly newValue?: Readonly<Record<string, unknown>> | null;
}

export interface AdminFinancePaymentOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface AdminFinancePaymentValidationError {
  readonly field: string;
  readonly message: string;
}

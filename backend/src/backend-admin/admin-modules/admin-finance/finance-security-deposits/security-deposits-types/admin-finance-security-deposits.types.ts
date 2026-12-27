// RESPONSIBILITY: Shared typed SQL row and repository input interfaces for security deposits.
// FLOW: repositories | services | mappers -> admin-finance-security-deposits.types.ts

export interface AdminFinanceDepositActorContext {
  readonly actorId?: string | undefined;
  readonly actorRole?: string | undefined;
}

export interface DepositSqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly member_id: string;
  readonly student_name?: string | null;
  readonly smart_id?: string | null;
  readonly student_phone?: string | null;
  readonly deposit_amount_minor: string;
  readonly deduction_amount_minor: string;
  readonly currency: string;
  readonly mode?: string | null;
  readonly deduction_reason: string | null;
  readonly collected_by: string;
  readonly collected_date: Date | string;
  readonly refunded_date: Date | string | null;
  readonly seat_code: string | null;
  readonly status: string;
  readonly lost_key_fee_minor?: string | null;
  readonly created_at: Date | string;
}

export interface DepositMemberOptionSqlRow {
  readonly id: string;
  readonly branch_id: string;
  readonly name: string;
  readonly member_code: string | null;
  readonly status: string;
}

export interface DepositMemberOptionsFilter {
  readonly libraryId: string;
  readonly branchId?: string | undefined;
  readonly search?: string | undefined;
  readonly limit: number;
}

export interface DepositListFilter {
  readonly libraryId: string;
  readonly branchId?: string | undefined;
  readonly status?: string | undefined;
  readonly page: number;
  readonly limit: number;
  readonly search?: string | undefined;
  readonly dateFrom?: string | undefined;
  readonly dateTo?: string | undefined;
}

export interface DepositCreateInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly memberId: string;
  readonly depositAmountMinor: number;
  readonly currency: string;
  readonly mode?: string;
  readonly collectedBy: string;
  readonly collectedDate: string;
  readonly seatCode: string | null;
  readonly overrideReason?: string | null;
}

export interface DepositSettleInput {
  readonly status: string;
  readonly deductionAmountMinor: number;
  readonly deductionDeltaMinor?: number | null;
  readonly appendDeductionReason?: boolean;
  readonly deductionReason: string | null;
  readonly refundedDate: string | null;
  readonly refundMode?: string | null;
  readonly transactionRef?: string | null;
  readonly actorId?: string | undefined;
  readonly processedBy?: string | undefined;
}

export interface DepositAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string | null;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
}

export interface DepositOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

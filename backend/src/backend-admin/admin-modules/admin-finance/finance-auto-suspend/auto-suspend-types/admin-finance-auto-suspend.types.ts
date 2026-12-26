// RESPONSIBILITY: Local SQL row, input, member summary, actor, audit, and outbox types for finance auto-suspend.
// FLOW: mappers | repositories | service | controllers -> admin-finance-auto-suspend.types.ts

export interface AutoSuspendRuleSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  enabled: boolean;
  overdue_grace_days: number | string;
  max_consecutive_absent_days: number | string;
  release_seat_on_suspend: boolean;
  send_whatsapp_warning?: boolean;
  updated_at: Date | string;
}

export interface SuspendedMemberSqlRow {
  id: string;
  name: string;
  member_code: string | null;
  phone: string | null;
  branch_id: string | null;
  branch_name: string | null;
  plan_name: string | null;
  seat_number: string | null;
  shift_name: string | null;
  due_fee_minor: string | number;
  currency: string | null;
  days_overdue: number | string;
  status: string;
  suspended_since?: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface SuspendedMemberItem {
  readonly id: string;
  readonly name: string;
  readonly memberCode: string | null;
  readonly phone: string | null;
  readonly branchId: string | null;
  readonly branchName: string | null;
  readonly planName: string | null;
  readonly seatNumber: string | null;
  readonly shiftName: string | null;
  readonly duesAmount: number;
  readonly currency: string;
  readonly daysOverdue: number;
  readonly status: string;
  readonly suspendedSince?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AutoSuspendUpsertInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly enabled: boolean;
  readonly overdueGraceDays: number;
  readonly maxConsecutiveAbsentDays: number;
  readonly releaseSeatOnSuspend: boolean;
  readonly sendWhatsappWarning?: boolean;
}

export interface AutoSuspendActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface AutoSuspendAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue?: Readonly<Record<string, unknown>> | null;
  readonly newValue?: Readonly<Record<string, unknown>> | null;
}

export interface AutoSuspendOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface AutoSuspendValidationError {
  readonly field: string;
  readonly message: string;
}

// RESPONSIBILITY: Shared SQL row, input, and actor types for admin seats matrix.
// FLOW: mappers | repositories | services | controllers -> admin-seats-matrix.types.ts

export interface MatrixCellSqlRow {
  readonly id: string;
  readonly seat_code: string;
  readonly zone_label: string | null;
  readonly shift_id: string | null;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly hardware_status: string;
  readonly student_name: string | null;
  readonly member_code: string | null;
  readonly phone?: string | null;
  readonly shift_name: string | null;
  readonly plan_name?: string | null;
  readonly locker_code?: string | null;
  readonly valid_from?: Date | string | null;
  readonly expiry_date: Date | string | null;
  readonly shift_allocations?: Record<string, {
    studentName?: string | null;
    memberCode?: string | null;
    phone?: string | null;
    shiftId?: string | null;
    shiftName?: string | null;
    planName?: string | null;
    lockerCode?: string | null;
    validFrom?: string | null;
    expiryDate?: string | null;
  }> | null;
}

export interface MatrixSeatLockRow {
  readonly id: string;
  readonly branch_id: string;
  readonly seat_code: string;
  readonly status: string;
  readonly shift_id?: string | null;
}

export interface MatrixActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface MatrixAllocateInput {
  readonly studentName: string;
  readonly smartId?: string;
  readonly phone?: string;
  readonly shiftId?: string;
  readonly shiftName?: string;
  readonly planId?: string;
  readonly planName?: string;
  readonly lockerCode?: string;
  readonly expiryDate?: string;
}

export interface MatrixAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string | null;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown>;
}

export interface MatrixOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

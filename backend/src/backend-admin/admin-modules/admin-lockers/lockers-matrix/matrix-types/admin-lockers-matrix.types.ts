// RESPONSIBILITY: Shared typed SQL row and repository input interfaces for lockers matrix.
// FLOW: repositories | services | mappers -> admin-lockers-matrix.types.ts

export interface AdminLockersActorContext {
  readonly actorId?: string | undefined;
  readonly actorRole?: string | undefined;
}

export interface LockerSqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly locker_code: string;
  readonly status: string;
  readonly allotted_by_staff_id: string | null;
  readonly allotted_by_manager: string | null;
  readonly allotted_member_id: string | null;
  readonly student_name?: string | null;
  readonly smart_id?: string | null;
  readonly student_phone?: string | null;
  readonly allotted_date: Date | string | null;
  readonly expiry_date: Date | string | null;
  readonly key_number?: string | null;
  readonly seat_number?: string | null;
  readonly lost_key_reported?: boolean | null;
  readonly lost_key_fine_minor?: string | null;
}

export interface LockerPolicySqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string | null;
  readonly monthly_rent_minor: string;
  readonly security_deposit_minor: string;
  readonly lost_key_fee_minor: string;
  readonly late_fee_per_day_minor: string;
  readonly currency: string;
  readonly updated_at: Date | string;
}

export interface LockerListFilter {
  readonly libraryId: string;
  readonly branchId?: string | undefined;
  readonly status?: string | undefined;
  readonly page: number;
  readonly limit: number;
  readonly search?: string | undefined;
}

export interface LockerUpdatePatch {
  readonly status?: string | undefined;
  readonly allottedMemberId?: string | undefined;
  readonly allottedByStaffId?: string | undefined;
  readonly studentName?: string | undefined;
  readonly smartId?: string | undefined;
  readonly allottedByManager?: string | undefined;
  readonly allottedDate?: string | undefined;
  readonly expiryDate?: string | undefined;
  readonly keyNumber?: string | undefined;
  readonly seatNumber?: string | undefined;
  readonly lostKeyReported?: boolean | undefined;
  readonly lostKeyFineMinor?: number | undefined;
}

export interface LockerPolicyUpsertInput {
  readonly branchId?: string | null;
  readonly monthlyRentMinor: number;
  readonly securityDepositMinor: number;
  readonly lostKeyFeeMinor: number;
  readonly lateFeePerDayMinor: number;
  readonly currency: string;
}

export interface LockerAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string | null;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
}

export interface LockerOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

// RESPONSIBILITY: Shared typed SQL row and repository input interfaces for member directory.
// FLOW: repositories | services | mappers -> admin-members-directory.types.ts

export interface AdminMemberActorContext {
  readonly actorId?: string | undefined;
  readonly actorRole?: string | undefined;
}

export interface MemberSqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly master_user_id: string | null;
  readonly member_code: string | null;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly plan_id: string | null;
  readonly plan_name?: string | null;
  readonly shift_id: string | null;
  readonly shift_name?: string | null;
  readonly seat_id: string | null;
  readonly seat_number?: string | null;
  readonly locker_id: string | null;
  readonly locker_number?: string | null;
  readonly enquiry_id: string | null;
  readonly category: string | null;
  readonly department: string | null;
  readonly status: string;
  readonly fee_status: string;
  readonly join_date: Date | string;
  readonly expiry_date: Date | string;
  readonly total_paid_minor: string;
  readonly due_fee_minor: string;
  readonly currency: string;
  readonly consecutive_absent_days: number;
  readonly photo_storage_key?: string | null;
  readonly photo_mime?: string | null;
  readonly documents?: Array<Record<string, string>> | null;
  readonly created_at: Date | string;
}

export interface MemberListFilter {
  readonly libraryId: string;
  readonly branchId?: string | undefined;
  readonly status?: string | undefined;
  readonly page: number;
  readonly limit: number;
  readonly search?: string | undefined;
}

export interface MemberCreateInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly planId: string | null;
  readonly shiftId: string | null;
  readonly seatId: string | null;
  readonly lockerId: string | null;
  readonly enquiryId: string | null;
  readonly category: string | null;
  readonly department: string | null;
  readonly joinDate: string;
  readonly expiryDate: string;
  readonly totalPaidMinor: number;
  readonly dueFeeMinor: number;
  readonly currency: string;
}

export interface MemberUpdatePatch {
  readonly name?: string | undefined;
  readonly phone?: string | undefined;
  readonly planId?: string | undefined;
  readonly shiftId?: string | undefined;
  readonly seatId?: string | null | undefined;
  readonly lockerId?: string | null | undefined;
  readonly status?: string | undefined;
  readonly feeStatus?: string | undefined;
  readonly expiryDate?: string | undefined;
  readonly category?: string | undefined;
  readonly department?: string | undefined;
  readonly acknowledgeFeeDelta?: boolean | undefined;
}

export interface MemberWaiverInput {
  readonly libraryId: string;
  readonly memberId: string;
  readonly branchId?: string | undefined;
  readonly category: string;
  readonly amountMinor: number;
  readonly reason: string;
}

export interface MemberOptionsResult {
  readonly plans: Array<{
    id: string;
    name: string;
    priceMinor: string;
    durationDays: number;
    comparePriceMinor?: string | null;
    applicableShiftIds?: string[];
    shiftSelectionMode?: string;
  }>;
  readonly shifts: Array<{ id: string; name: string; startTime: string; endTime: string }>;
  readonly seats: Array<{ id: string; seatCode: string }>;
  readonly lockers: Array<{ id: string; lockerCode: string }>;
}

export interface MemberAuditLogInput {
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

export interface MemberOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

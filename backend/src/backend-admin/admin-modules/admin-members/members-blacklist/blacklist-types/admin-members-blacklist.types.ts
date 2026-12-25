// RESPONSIBILITY: Shared typed SQL row and repository input interfaces for member blacklist.
// FLOW: repositories | services | mappers -> admin-members-blacklist.types.ts

export interface AdminBlacklistActorContext {
  readonly actorId?: string | undefined;
  readonly actorRole?: string | undefined;
}

export interface BlacklistSqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly member_id: string | null;
  readonly branch_id: string | null;
  readonly branch_name?: string | null;
  readonly student_name: string;
  readonly phone: string;
  readonly reason: string;
  readonly category: string;
  readonly ban_scope: string;
  readonly ban_duration: string;
  readonly blacklisted_by: string;
  readonly blacklisted_on: Date | string | null;
  readonly previous_seat: string | null;
  readonly status: string;
  readonly ban_valid_until: Date | string | null;
  readonly incident_date: Date | string | null;
  readonly incident_location: string | null;
  readonly fir_ref_no: string | null;
  readonly revoked_seat: boolean;
  readonly revoked_locker: boolean;
  readonly blocked_biometric: boolean;
  readonly confiscated_deposit: boolean;
  readonly incident_notes: string | null;
  readonly pardon_reason?: string | null;
  readonly pardon_date?: Date | string | null;
  readonly pardoned_by?: string | null;
  readonly created_at: Date | string;
}

export interface BlacklistListFilter {
  readonly libraryId: string;
  readonly branchId?: string | undefined;
  readonly status?: string | undefined;
  readonly page: number;
  readonly limit: number;
  readonly search?: string | undefined;
}

export interface BlacklistCreateInput {
  readonly libraryId: string;
  readonly memberId: string | null;
  readonly branchId: string | null;
  readonly studentName: string;
  readonly phone: string;
  readonly reason: string;
  readonly category: string;
  readonly banScope: string;
  readonly banDuration: string;
  readonly blacklistedBy: string;
  readonly previousSeat: string | null;
  readonly banValidUntil: string | null;
  readonly incidentDate: string | null;
  readonly incidentLocation: string | null;
  readonly firRefNo: string | null;
  readonly revokedSeat: boolean;
  readonly revokedLocker: boolean;
  readonly blockedBiometric: boolean;
  readonly confiscatedDeposit: boolean;
  readonly incidentNotes: string | null;
}

export interface BlacklistRevokeInput {
  readonly pardonReason: string;
  readonly pardonedBy: string;
}

export interface BlacklistAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string | null;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
}

export interface BlacklistOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly actorId?: string | null;
  readonly requestId?: string | null;
  readonly payload: Record<string, unknown>;
}

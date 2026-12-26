// RESPONSIBILITY: Shared SQL row, input, filter, option, and actor types for member enquiries (CRM).
// FLOW: mappers | repositories | services | controllers -> admin-members-enquiries.types.ts

export interface AdminEnquiryDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly name: string;
  readonly phone: string;
  readonly preferred_shift: string | null;
  readonly source: string | null;
  readonly handled_by: string | null;
  readonly status: string;
  readonly lost_reason: string | null;
  readonly notes: string | null;
  readonly enquiry_date: Date | string | null;
  readonly converted_member_id: string | null;
  readonly latest_follow_up_date?: Date | string | null;
  readonly created_at: Date | string;
}

export interface AdminEnquiryFollowUpDbRow {
  readonly id: string;
  readonly enquiry_id: string;
  readonly follow_up_date: Date | string;
  readonly remark: string;
  readonly by_staff_name: string;
  readonly created_at: Date | string;
}

export interface AdminEnquiryActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface AdminEnquiryListFilter {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly status?: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
}

export interface AdminEnquiryCreateInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly name: string;
  readonly phone: string;
  readonly preferredShift: string | null;
  readonly source: string | null;
  readonly handledBy: string | null;
  readonly notes: string | null;
  readonly enquiryDate: string | null;
}

export interface AdminEnquiryUpdatePatch {
  readonly name?: string;
  readonly phone?: string;
  readonly preferredShift?: string | null;
  readonly source?: string | null;
  readonly handledBy?: string | null;
  readonly notes?: string | null;
  readonly enquiryDate?: string;
}

export interface AdminEnquiryFollowUpInput {
  readonly followUpDate: string;
  readonly remark: string;
  readonly byStaff: string;
}

export interface AdminEnquiryAuditLogInput {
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

export interface AdminEnquiryOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

export interface AdminEnquiryStaffOption {
  readonly id: string;
  readonly name: string;
  readonly roleLabel: string;
}

export interface AdminEnquiryShiftOption {
  readonly id: string;
  readonly name: string;
  readonly startTime: string;
  readonly endTime: string;
}

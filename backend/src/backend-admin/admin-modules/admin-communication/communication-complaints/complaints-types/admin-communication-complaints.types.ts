// RESPONSIBILITY: Internal SQL row, filter, write, audit, and outbox types for member complaints.
// FLOW: mappers | repositories | services -> admin-communication-complaints.types.ts

import type {
  AdminComplaintPriorityType,
  AdminComplaintStatusType,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';

export interface AdminComplaintSqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly member_id: string | null;
  readonly anonymous: boolean;
  readonly subject: string;
  readonly description: string;
  readonly status: string;
  readonly priority: string;
  readonly category: string | null;
  readonly is_escalated_to_hq: boolean;
  readonly seat_number: string | null;
  readonly student_name?: string | null;
  readonly student_phone: string | null;
  readonly resolved_by: string | null;
  readonly resolved_date: Date | string | null;
  readonly resolved_note: string | null;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

export interface AdminComplaintListFilter {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly status?: AdminComplaintStatusType;
  readonly priority?: AdminComplaintPriorityType;
  readonly escalated?: boolean;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
}

export interface AdminComplaintCreateInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly memberId: string | null;
  readonly anonymous: boolean;
  readonly subject: string;
  readonly description: string;
  readonly priority: AdminComplaintPriorityType;
  readonly category: string | null;
  readonly seatNumber: string | null;
  readonly studentName: string | null;
  readonly studentPhone: string | null;
}

export interface AdminComplaintUpdateStatusInput {
  readonly status: AdminComplaintStatusType;
  readonly isEscalatedToHq?: boolean;
  readonly resolvedBy: string | null;
  readonly resolvedNote?: string | null;
}

export interface AdminComplaintAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly detail?: string | null;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
}

export interface AdminComplaintOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly libraryId?: string;
  readonly branchId?: string | null;
  readonly actorId?: string | null;
  readonly requestId?: string | null;
  readonly payload: Record<string, unknown>;
}

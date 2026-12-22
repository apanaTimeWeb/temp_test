// RESPONSIBILITY: Pure mapper transforming admin_complaints SQL rows with anonymous masking and LIKE escaping.
// FLOW: repositories -> admin-communication-complaints.mapper.ts -> domain model

import type {
  AdminCommunicationComplaintDomain,
  AdminComplaintPriorityType,
  AdminComplaintStatusType,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';
import type { AdminComplaintSqlRow } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-types/admin-communication-complaints.types.js';

function formatDateOnly(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    // pg parses DATE columns as local-midnight Date objects; use local getters to avoid IST->UTC day shift
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }
  return String(value).slice(0, 10);
}

export function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

export function mapAdminComplaintRow(row: AdminComplaintSqlRow): AdminCommunicationComplaintDomain {
  const isAnonymous = Boolean(row.anonymous);
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    branchName: row.branch_name ?? null,
    memberId: isAnonymous ? null : row.member_id,
    anonymous: isAnonymous,
    subject: row.subject,
    description: row.description,
    status: row.status as AdminComplaintStatusType,
    priority: row.priority as AdminComplaintPriorityType,
    category: row.category,
    isEscalatedToHq: Boolean(row.is_escalated_to_hq),
    seatNumber: row.seat_number,
    studentName: isAnonymous ? null : (row.student_name ?? null),
    studentPhone: isAnonymous ? null : row.student_phone,
    resolvedBy: row.resolved_by,
    resolvedDate: formatDateOnly(row.resolved_date),
    resolvedNote: row.resolved_note,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

// RESPONSIBILITY: Pure mapper transforming admin_complaints rows to AdminCommunicationComplaintDomain.
// FLOW: AdminCommunicationComplaintsRepository -> admin-communication-complaints.mapper.ts -> mapped output

import type {
  AdminCommunicationComplaintDomain,
  AdminComplaintPriorityType,
  AdminComplaintStatusType,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';

export interface AdminComplaintSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  member_id: string | null;
  anonymous: boolean;
  subject: string;
  description: string;
  status: string;
  priority: string;
  category: string | null;
  is_escalated_to_hq: boolean;
  seat_number: string | null;
  student_name?: string | null;
  student_phone: string | null;
  resolved_by: string | null;
  resolved_date: string | null;
  resolved_note: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export function mapAdminComplaintRow(row: AdminComplaintSqlRow): AdminCommunicationComplaintDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    branchName: row.branch_name ?? null,
    memberId: row.anonymous ? null : row.member_id,
    anonymous: Boolean(row.anonymous),
    subject: row.subject,
    description: row.description,
    status: row.status as AdminComplaintStatusType,
    priority: row.priority as AdminComplaintPriorityType,
    category: row.category,
    isEscalatedToHq: Boolean(row.is_escalated_to_hq),
    seatNumber: row.seat_number,
    studentName: row.anonymous ? null : (row.student_name ?? null),
    studentPhone: row.anonymous ? null : row.student_phone,
    resolvedBy: row.resolved_by,
    resolvedDate: row.resolved_date ? String(row.resolved_date).slice(0, 10) : null,
    resolvedNote: row.resolved_note,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

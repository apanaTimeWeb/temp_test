// RESPONSIBILITY: Pure mapper transforming admin_notices rows to AdminCommunicationNoticeDomain.
// FLOW: AdminCommunicationNoticesRepository -> admin-communication-notices.mapper.ts -> mapped output

import type {
  AdminCommunicationNoticeDomain,
  AdminNoticePriorityType,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

export interface AdminNoticeSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  superadmin_notice_id: string | null;
  title: string;
  message: string;
  valid_till: string;
  priority: string;
  channels: string[];
  created_at: Date | string;
  updated_at: Date | string;
}

export function mapAdminNoticeRow(row: AdminNoticeSqlRow): AdminCommunicationNoticeDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    branchName: row.branch_name ?? null,
    superadminNoticeId: row.superadmin_notice_id,
    title: row.title,
    message: row.message,
    validTill: String(row.valid_till).slice(0, 10),
    priority: row.priority as AdminNoticePriorityType,
    channels: Array.isArray(row.channels) ? row.channels : [],
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

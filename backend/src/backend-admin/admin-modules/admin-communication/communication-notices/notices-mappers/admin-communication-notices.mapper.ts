// RESPONSIBILITY: Pure mapper transforming admin_notices rows with safe local DATE formatting and LIKE escaping.
// FLOW: repositories -> admin-communication-notices.mapper.ts -> domain model

import { ADMIN_COMMUNICATION_NOTICES_DATE_RE } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';

import type {
  AdminCommunicationNoticeDomain,
  AdminNoticePriorityType,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';
import type { AdminNoticeSqlRow } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-types/admin-communication-notices.types.js';

export function formatNoticeDateOnly(value: Date | string | null | undefined): string {
  if (!value) return '';
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    // pg parses DATE columns as local-midnight Date objects; use local getters to avoid IST->UTC day shift
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }
  return String(value).slice(0, 10);
}

export function isValidCalendarDate(value: string): boolean {
  if (!ADMIN_COMMUNICATION_NOTICES_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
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
    validTill: formatNoticeDateOnly(row.valid_till),
    priority: row.priority as AdminNoticePriorityType,
    channels: Array.isArray(row.channels) ? row.channels : [],
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}
